const pool = require("../config/database");
const customError = require("../utils/customError");
const asyncErrorHandler = require("../utils/asyncErrorHandler");

exports.getAllCourses = asyncErrorHandler(async (req, res, next) => {
  // const courses = await pool.query("SELECT * FROM courses ORDER BY id ASC");
  const query = `
  SELECT
    c.*,
    (SELECT code FROM departments WHERE id = c.department_id) AS code,
    COALESCE(
      json_agg(
        json_build_object(
          'lecturer_id', l.id,
          'title', u.title,
          'first_name', u.first_name, 
          'middle_name', u.middle_name, 
          'last_name', u.last_name,
          'rank', l.lecturer_rank,
          'is_lead',cl.is_lead
        )
      ) FILTER (WHERE l.id IS NOT NULL),
      '[]'
    ) AS lecturers
  FROM courses c
  LEFT JOIN course_lecturers cl ON c.id = cl.course_id
  LEFT JOIN lecturers l ON cl.lecturers_id = l.id
  LEFT JOIN users u ON l.user_id = u.id
  GROUP BY c.id
  ORDER BY c.id ASC;
  `;

  // const query = "SELECT * FROM courses";

  const courses = await pool.query(query);

  res.status(200).json({
    status: "success",
    data: {
      courses: courses.rows,
    },
  });
});

exports.getCourseById = asyncErrorHandler(async (req, res, next) => {
  const { id } = req.params;

  // const course = await pool.query("SELECT * FROM courses WHERE id = $1", [id]);

  const query = `
    SELECT c*, 
      COALESC(
        json_agg(
          json_build_object(  
            'lecturers_id',l.id,
            'title', u.title,
            'first_name', u.first_name, 
            'middle_name', u.middle_name, 
            'last_name', u.last_name,
            'is_lead',cl.is_lead,
            'rank',l.rank
          )
        ) FILTER (WHERE l.id IS NOT NULL), 
         '[]'
      ) AS lecturers
    FROM courses c
    LEFT JOIN course_lecturers AS cl WHERE c.id = cl.course_id
    LEFT JOIN lectuers AS l WHERE l.id = cl.lecturers_id
    LEFT JOIN users AS u WHERE u.id = l.user_id
    WHERE id = $1
    GROUP BY c.id;
  `;

  const course = await pool.query(query, [id]);

  if (course.rows.length === 0) {
    const err = new customError("Course not found", 404);
    return next(err);
  }

  res.status(200).json({
    status: "success",
    data: {
      courses: course.rows[0],
    },
  });
});

exports.createCourse = asyncErrorHandler(async (req, res, next) => {
  // 1. Normalize input to always be an array of course objects
  let rawData = req.body.courses !== undefined ? req.body.courses : req.body;

  if (!rawData || (Array.isArray(rawData) && rawData.length === 0)) {
    const err = new customError("No data found", 400);
    return next(err);
  }

  const courses = Array.isArray(rawData) ? rawData : [rawData];
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const values = [];

    const placeholder = courses.map((course, index) => {
      const offset = index * 8;

      values.push(
        course.course_code,
        course.course_title,
        course.course_level,
        course.course_unit,
        course.semester,
        course.isgeneral,
        course.total_enrolled,
        course.department_id,
      );

      return `($${offset + 1}, $${offset + 2}, $${offset + 3}, $${offset + 4}, $${offset + 5}, $${offset + 6}, $${offset + 7}, $${offset + 8})`;
    });

    const query = `INSERT INTO courses(course_code, course_title, course_level, course_unit, semester, total_enrolled, isgeneral, department_id ) VALUES${placeholder.join(", ")} RETURNING *`;

    const result = await client.query(query, values);

    const courseLecturers = [];
    const courseLecturersPlaceholder = [];

    result.rows.forEach((course, index) => {
      const originalCourse = courses[index];
      const lecturerId = originalCourse.lecturer_id;

      if (lecturerId) {
        const offSet = courseLecturers.length;
        courseLecturers.push(course.id, lecturerId, true);
        courseLecturersPlaceholder.push(
          `($${offSet + 1}, $${offSet + 2}, $${offSet + 3})`,
        );
      }
    });

    if (courseLecturers.length > 0) {
      const query = `INSERT INTO course_lecturers(course_id, lecturers_id, is_lead) VALUES ${courseLecturersPlaceholder.join(", ")} `;
      await client.query(query, courseLecturers);
    }

    await client.query("COMMIT");

    res.status(201).json({
      status: "Success",
      message: "courses created successfully!..",
      data: {
        courses: result.rows.length === 1 ? result.rows[0] : result.rows,
      },
    });
  } catch (error) {
    await client.query("ROLLBACK");
    return next(error);
  } finally {
    client.release();
  }
});

exports.updateCourse = asyncErrorHandler(async (req, res, next) => {
  const { id } = req.params;
  const data = req.body.courses || req.body;

  const {
    course_code,
    course_title,
    course_level,
    course_unit,
    semester,
    isgeneral,
    total_enrolled,
    department_id,
    lecturer_id,
  } = data;

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const query = `UPDATE courses SET course_code = $1,
        course_title = $2,
        course_level = $3,
        course_unit = $4,
        semester= $5,
        isgeneral= $6,
        total_enrolled = $7,
        department_id = $8
        WHERE id = $9 RETURNING *`;

    const values = [
      course_code,
      course_title,
      course_level,
      course_unit,
      semester,
      isgeneral,
      total_enrolled,
      department_id,
      id,
    ];

    const courseResult = await client.query(query, values);

    if (courseResult.rows.length === 0) {
      const err = new customError("Course not found", 404);
      return next(err);
    }

    // Step A: Reset any existing lead lecturer for this course
    await client.query(
      `UPDATE course_lecturers 
       SET is_lead = false 
       WHERE course_id = $1 AND is_lead = true`,
      [id],
    );

    if (lecturer_id && lecturer_id !== "") {
      const insertCourseLecturer = `INSERT INTO course_lecturers(course_id, lecturers_id, is_lead) 
      VALUES($1,$2,true) 
      ON CONFLICT(course_id, lecturers_id)
      DO UPDATE SET is_lead = true`;

      await client.query(insertCourseLecturer, [id, Number(lecturer_id)]);
    }

    await client.query("COMMIT");

    res.status(200).json({
      status: "success",
      message: "Course updated successfully",
      data: {
        courses: courseResult.rows[0],
      },
    });
  } catch (error) {
    await client.query("ROLLBACK");
    return next(error);
  } finally {
    client.release();
  }
});

exports.deleteCourse = asyncErrorHandler(async (req, res, next) => {
  const { id } = req.params;
  const result = await pool.query(
    "DELETE FROM courses WHERE id=$1 RETURNING *",
    [id],
  );

  if (result.rowCount === 0) {
    const err = new customError("Course not found", 404);
    return next(err);
  }
  res.status(200).json({
    status: "success",
    message: "Course deleted successfully",
    data: {
      courses: null,
    },
  });
});

// exports.assignLecturerToCourse = asyncErrorHandler(async (req, res, next) => {
//   //The course ID comes from the URL endpoint: POST /api/courses/1/lecturers $\rightarrow$ req.params.id = 1.
//   const { id: course_id } = req.params;

//   const { lecturers_id, is_lead } = req.body;

//   if (!lecturers_id) {
//     const err = new customError("lecturers_id is required", 400);
//     return next(err);
//   }

//   // If this lecturer is being marked as Lead, strip the lead title from any previous lecturer for this course
//   if (is_lead) {
//     await pool.query(
//       "UPDATE course_lecturers SET is_lead = FALSE WHERE course_id = $1",
//       [course_id],
//     );
//   }

//   const query = `INSERT INTO
//                   course_lecturers(course_id, lecturers_id, is_lead)
//                   VALUES($1,$2,$3)
//                   ON CONFLICT (course_id, lecturers_id)
//                   DO UPDATE SET is_lead = EXCLUDED.is_lead
//                   RETURNING *`;
//   const values = [course_id, lecturers_id, is_lead];

//   const result = await pool.query(query, values);

//   if (result.rows.length === 0) {
//     return next(new customError("Not found", 404));
//   }

//   res.status(200).json({
//     status: "success",
//     message: "Lecturer assigned successfully",
//     body: {
//       course_lecturers: result.rows[0],
//     },
//   });
// });
exports.removeLectuer = asyncErrorHandler(async (req, res, next) => {
  const { id: course_id, lecturer_id: lecturers_id } = req.params;
  const query = `DELETE FROM course_lecturers WHERE id=$1 AND lecturers_id = $2 RETURNING *`;
  const values = [course_id, lecturers_id];
  const result = await pool.query(query, values);

  if (result.rows.length === 0) {
    return next(new customError("Lecturer not found", 404));
  }

  res.status(200).json({
    status: "success",
    message: "Lecturer deleted successfully",
    body: null,
  });
});
