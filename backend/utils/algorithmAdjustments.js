const pool = require("../config/database");

const formatTimeHHMMSS = (date = new Date()) => {
  return date.toLocaleTimeString("en-GB", {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }); // e.g. "08:42:11"
};

/**
 * Records an algorithm or NLP-triggered schedule adjustment.
 */
async function logAlgorithmAdjustment(
  clientOrPool,
  {
    entity,
    action,
    source = "NLP Controller",
    rawCommand = null,
    occurredAt = new Date(),
  },
) {
  const displayTime = formatTimeHHMMSS(occurredAt);

  const result = await clientOrPool.query(
    `INSERT INTO algorithm_adjustments (
       occurred_at,
       display_time,
       entity,
       action,
       source,
       raw_command
     )
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [occurredAt, displayTime, entity, action, source, rawCommand],
  );

  return result.rows[0];
}

module.exports = { logAlgorithmAdjustment, formatTimeHHMMSS };
