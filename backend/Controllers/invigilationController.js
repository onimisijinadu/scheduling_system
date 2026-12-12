const pool = require("../config/database");
const AsyncErrorHandler = require("../utils/asyncErrorHandler");
const customError = require("../utils/customError");

exports.getInvigilationRoster = AsyncErrorHandler(async (req, res, next) => {
  const { date } = req.query;

  const query = `
    SELECT
      i.exam_date,
      i.session_time,
      c.id AS course_id,
      c.course_code,
      c.course_title,
      c.course_level,
      h.id AS hall_id,
      h.hall_code,
      h.hall_name,
      h.exam_capacity,
      MAX(
        CASE WHEN i.is_lead = TRUE THEN 
          TRIM(CONCAT_WS(' ', u.title, u.first_name, u.last_name))
        END
      ) AS lead_invigilator,
      COALESCE(
        json_agg(
          json_build_object(
            'lecturer_id', l.id,
            'name', TRIM(CONCAT_WS(' ', u.title, u.first_name, u.last_name)),
            'rank', l.lecturer_rank
          )
        ) FILTER (WHERE i.is_lead = FALSE AND u.id IS NOT NULL),
        '[]'
      ) AS assisting_lecturers
    FROM invigilation_assignments i
    JOIN courses c ON i.course_id = c.id
    JOIN halls h ON i.hall_id = h.id
    LEFT JOIN lecturers l ON i.lecturer_id = l.id
    LEFT JOIN users u ON u.id = l.user_id
    ${date ? "WHERE i.exam_date::date = $1::date" : ""}
    GROUP BY
      i.exam_date,
      i.session_time,
      c.id,
      h.id
    ORDER BY
      i.exam_date ASC,
      i.session_time ASC;
  `;

  const roster = await pool.query(query, date ? [date] : []);

  res.status(200).json({
    status: "success",
    data: {
      roster: roster.rows,
    },
  });
});

exports.getRosterById = AsyncErrorHandler(async (req, res, next) => {
  const id = req.user.id;

  const query = `
    SELECT
      i.id AS assignment_id,
      i.exam_date,
      i.session_time,
      i.is_lead,
      CASE
        WHEN i.is_lead = TRUE THEN 'Lead Invigilator'
        ELSE 'Assisting Invigilator'
      END AS role,
      c.id AS course_id,
      c.course_code,
      c.course_title,
      c.course_level,
      h.id AS hall_id,
      h.hall_code,
      h.hall_name,
      h.exam_capacity
    FROM invigilation_assignments i
    JOIN courses c ON i.course_id = c.id
    JOIN halls h ON i.hall_id = h.id
    JOIN lecturers l ON i.lecturer_id = l.id
    WHERE l.user_id = $1
    ORDER BY
      i.exam_date ASC,
      i.session_time ASC;
  `;

  const result = await pool.query(query, [id]);

  res.status(200).json({
    status: "success",
    data: {
      roster: result.rows,
    },
  });
});
