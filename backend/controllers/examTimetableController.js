const pool = require("../config/database");
const asyncErrorHandler = require("../utils/asyncErrorHandler");

const GenerateTimetable = require("../algorithm/generate_exam_timetable");
const validateTimetable = require("../utils/validateTimetable");

const customError = require("../utils/customError");

//helper date generator
const generateExamDates = (startDate, numberOfDays) => {
  const dates = []; //empty date that stores all the exam days

  let currentDate = new Date(startDate); //set the recieved date to javascript date s we can perfrm addition with sunday as 0 and saturday as 6.

  while (dates.length <= numberOfDays) {
    //.getDay() returns the day of the week as an integer from 0 (Sunday) to 6 (Saturday).
    if (currentDate.getDay() !== 0) {
      //formats the date into standard ISO format: "2026-10-12T00:00:00.000Z"
      dates.push(currentDate.toISOString().split("T")[0]); //slices off the timestamp after "T", leaving only "YYYY-MM-DD" ("2026-10-12"), which matches PostgreSQL's DATE column format, and appends it to dates.
    }

    //Advances current forward by 1 calendar day on every loop iteration (whether the day was added or skipped). JavaScript automatically handles month and year rollovers (e.g., October 31 advances to November 1).
    currentDate.setDate(currentDate.getDate() + 1);
  }

  return dates;
};

// *
exports.getExamTimeTable = asyncErrorHandler(async (req, res, next) => {
  const query = `SELECT
    es.exam_date,
    es.session_time,
    es.days_of_week,
    es.day_number,
    c.id AS course_id,
    c.course_code,
    c.course_title,
    c.course_level,
    c.total_enrolled,
    COALESCE(
      json_agg(
        json_build_object(
          'exam_venue', h.hall_code,
          'allocated_students', es.allocated_students
        )
      )
        FILTER (WHERE h.id IS NOT NULL), '[]'
    ) AS venues
     FROM exam_schedules es
     JOIN courses c ON es.course_id = c.id
     LEFT JOIN halls h ON es.hall_id = h.id

     GROUP BY 
     c.id,
      es.exam_date,
      es.session_time,
      es.days_of_week,
      es.day_number
     ORDER BY 
      es.exam_date ASC,
      es.session_time ASC;
  `;

  const exam_timetable = await pool.query(query);

  res.status(200).json({
    status: "success",
    data: {
      timetable: exam_timetable.rows,
    },
  });
});

exports.generateExamTimeTable = asyncErrorHandler(async (req, res, next) => {
  const {
    start_date,
    duration_days = 14,
    semester,
  } = req.body.timetable || req.body;

  if (!start_date) {
    return next(new customError("Exam start date is required", 400));
  }

  const coursesQuery = `
    SELECT 
    c.id, 
    c.course_code, 
    c.course_title, 
    c.course_unit, 
    c.total_enrolled, 
    c.isgeneral, 
    c.course_level, 
    c.department_id,
     COALESCE(
        json_agg(
          json_build_object(
            'lecturer_id', cl.lecturers_id,
            'is_lead', cl.is_lead
          )
        ) FILTER (WHERE cl.lecturers_id IS NOT NULL),
        '[]'
      ) AS course_lecturers
    FROM courses c
    LEFT JOIN course_lecturers cl ON c.id = cl.course_id
    ${semester ? "WHERE LOWER(c.semester) = LOWER($1)" : ""}
    GROUP BY c.id
    ORDER BY c.course_unit DESC, c.total_enrolled DESC;
  `;

  const coursesResult = await pool.query(
    coursesQuery,
    semester ? [semester] : [],
  );
  const courses = coursesResult.rows;

  if (courses.length === 0) {
    return next(new customError("No course found", 404));
  }

  const hallsQuery = `
    SELECT id, hall_name, exam_capacity
    FROM halls
    WHERE LOWER(status) = $1
    ORDER BY exam_capacity DESC;
  `;

  const hallResult = await pool.query(hallsQuery, ["available"]);
  const halls = hallResult.rows;

  if (halls.length === 0) {
    return next(new customError("No hall found", 404));
  }

  const lecturersQuery = `
  SELECT 
    l.id,
    l.user_id,
    l.department_id,
    l.invigilation_per_week,
    l.lecturer_rank,
    l.lecturer_status,
    u.title,
    u.first_name,
    u.middle_name,
    u.last_name
  FROM lecturers l
  JOIN users u ON l.user_id = u.id
  WHERE LOWER(l.lecturer_status) = 'available'
  ORDER BY l.id ASC;
`;
  const lecturersResult = await pool.query(lecturersQuery);
  const lecturers = lecturersResult.rows;

  const examDates = generateExamDates(start_date, Number(duration_days));

  // Pass a single object matching { courses, halls, examDates }
  const { ExamTimeTable, unscheduledCourses, Invigilations } =
    GenerateTimetable({
      courses,
      halls,
      examDates,
      lecturers,
    });

  const validation = validateTimetable({
    ExamTimeTable,
    courses,
    halls,
    invigilatorAssignments: Invigilations,
  });

  // console.log("Hard Constraint Audit:", validation);

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    await client.query("DELETE FROM invigilation_assignments");
    await client.query("DELETE FROM exam_schedules");

    const insertQuery = `
      INSERT INTO exam_schedules (course_id, hall_id, days_of_week, exam_date, session_time, allocated_students, day_number)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
    `;


    for (const entry of ExamTimeTable) {
      const dayOfWeek = entry.days_of_week || "Monday";
      await client.query(insertQuery, [
        entry.course_id,
        entry.hall_id,
        entry.days_of_week,
        entry.exam_date,
        entry.session_time,
        entry.allocated_students,
        entry.day_number,
      ]);
    }

    const invigilationQuery = `
    INSERT INTO invigilation_assignments (course_id, lecturer_id, hall_id, exam_date, session_time, is_lead)
    VALUES($1, $2, $3, $4, $5, $6)
    `;

    for (const entry of Invigilations) {
      const invigilators = [
        entry.course_id,
        entry.lecturer_id,
        entry.hall_id,
        entry.exam_date,
        entry.session_time,
        entry.is_lead,
      ];

      await client.query(invigilationQuery, invigilators);
    }

    await client.query("COMMIT");

    if (unscheduledCourses.length > 0) {
      return res.status(200).json({
        status: "warning",
        message: `Timetable generated with ${unscheduledCourses.length} unscheduled course(s).`,
        data: {
          timetable: ExamTimeTable,
          unscheduledCourses,
        },
      });
    }

    if (!validation.isValid) {
      return res.status(200).json({
        status: "warning",
        message: `Generated with ${validation.violationCount} constraint violation(s).`,
        data: {
          timetable: ExamTimeTable,
          violations: validation.violations,
          warnings: validation.warnings
        },
      });
    }

    return res.status(201).json({
      status: "success",
      message: "Generated Successfully!",
      data: {
        total_scheduled_slots: ExamTimeTable.length,
        scheduled_Invigilator: Invigilations,
        unscheduled_courses: unscheduledCourses,
        violations: validation.violations,
        warnings: validation.warnings
      },
    });
  } catch (error) {
    await client.query("ROLLBACK");
    return next(error);
  } finally {
    client.release();
  }
});
