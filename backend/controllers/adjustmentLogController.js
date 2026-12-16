const pool = require("../config/database");
const asyncErrorHandler = require("../utils/asyncErrorHandler");

exports.getRecentAdjustments = asyncErrorHandler(async (req, res, next) => {
  const limit = Math.min(Math.max(Number(req.query.limit) || 25, 1), 100);

  const result = await pool.query(
    `SELECT
       id,
       occurred_at,
       COALESCE(
         display_time,
         TO_CHAR(occurred_at AT TIME ZONE 'UTC', 'HH24:MI:SS')
       ) AS timestamp,
       entity,
       action,
       source,
       raw_command
     FROM algorithm_adjustments
     ORDER BY occurred_at DESC, id DESC
     LIMIT $1`,
    [limit],
  );

  res.status(200).json({
    status: "success",
    results: result.rows.length,
    data: {
      adjustments: result.rows,
    },
  });
});
