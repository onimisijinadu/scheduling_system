const { GoogleGenAI, Type } = require("@google/genai");
const pool = require("../config/database");
const AsyncErrorHandler = require("../utils/asyncErrorHandler");
const customError = require("../utils/customError");
const validateTimetable = require("../utils/validateTimetable");
const { logAlgorithmAdjustment } = require("../utils/algorithmAdjustments"); // wherever you saved the helper

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const generateWithRetry = async (params, retries = 3) => {
  let lastError;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      return await ai.models.generateContent(params);
    } catch (err) {
      lastError = err;
      const msg = String(err?.message || "");
      const isTransient =
        err?.status === 503 ||
        msg.includes("503") ||
        msg.includes("UNAVAILABLE") ||
        msg.includes("high demand");
      if (!isTransient || attempt === retries) throw err;
      await sleep(500 * attempt);
    }
  }
  throw lastError;
};

const extractViolationMessage = (violation) => {
  if (!violation) return "Hard constraint conflict detected.";
  if (typeof violation === "string") return violation;
  return (
    violation.message ||
    violation.violations ||
    violation.reason ||
    JSON.stringify(violation)
  );
};

const normalizeLecturerName = (str) =>
  String(str || "")
    .toLowerCase()
    .replace(
      /\b(prof|professor|dr|doctor|mr|mrs|ms|miss|engr|mallam|mal)\.?\b/g,
      "",
    )
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();

const resolveLecturerId = (lecturers, id, name) => {
  if (id && lecturers.some((l) => Number(l.id) === Number(id))) {
    return Number(id);
  }
  const target = normalizeLecturerName(name);
  if (!target) return null;

  const exact = lecturers.find((l) => normalizeLecturerName(l.name) === target);
  if (exact) return Number(exact.id);

  const partial = lecturers.find((l) => {
    const candidate = normalizeLecturerName(l.name);
    return candidate.includes(target) || target.includes(candidate);
  });
  return partial ? Number(partial.id) : null;
};

const commandSchema = {
  type: Type.OBJECT,
  properties: {
    action: {
      type: Type.STRING,
      description:
        "SWAP_COURSES (swap two courses), RESCHEDULE_EXAM (move one course to new date/session), CHANGE_HALL (change hall_code of one course), SWAP_INVIGILATOR (replace one lecturer with another on a course), or UNSUPPORTED.",
    },
    course_code: {
      type: Type.STRING,
      description: "Primary course code, e.g., CSC301",
    },
    second_course_code: {
      type: Type.STRING,
      description: "Second course code for SWAP_COURSES",
    },
    target_date: {
      type: Type.STRING,
      description: "Date in YYYY-MM-DD format",
    },
    target_session: {
      type: Type.STRING,
      description:
        "One of: '08:30 AM - 11:30 AM', '09:30 AM - 12:30 PM', '10:30 AM - 01:30 PM', '11:30 AM - 02:30 PM', '02:30 PM - 05:30 PM'",
    },
    target_hall_code: {
      type: Type.STRING,
      description: "Exact hall_code from halls list",
    },
    old_lecturer_id: { type: Type.INTEGER, description: "Current lecturer ID" },
    old_lecturer_name: {
      type: Type.STRING,
      description: "Current lecturer name",
    },
    new_lecturer_id: {
      type: Type.INTEGER,
      description: "Replacement lecturer ID",
    },
    new_lecturer_name: {
      type: Type.STRING,
      description: "Replacement lecturer name",
    },
    reason: {
      type: Type.STRING,
      description: "Summary or helpful hint if UNSUPPORTED",
    },
  },
  required: ["action"],
};

exports.executeNlpCommand = AsyncErrorHandler(async (req, res, next) => {
  const { command } = req.body;
  if (!command || !String(command).trim()) {
    return next(
      new customError(
        "Enter a command (e.g., 'Swap CSC301 and CSC401', 'Move CSC301 to 2026-12-17 afternoon', 'Move CSC301 to hall TWT').",
        400,
      ),
    );
  }

  const [coursesRes, hallsRes, datesRes, lecturersRes] = await Promise.all([
    pool.query("SELECT id, course_code, course_title FROM courses"),
    pool.query("SELECT id, hall_code, exam_capacity FROM halls"),
    pool.query(
      "SELECT DISTINCT exam_date::text AS date FROM exam_schedules ORDER BY date ASC",
    ),
    pool.query(`
      SELECT l.id, TRIM(CONCAT_WS(' ', u.first_name, u.last_name)) AS name
      FROM lecturers l
      JOIN users u ON l.user_id = u.id
    `),
  ]);

  const systemContext = `
Convert the user instruction into JSON matching the schema.
Actions:
- SWAP_COURSES: exchange two courses ('course_code' and 'second_course_code').
- RESCHEDULE_EXAM: move one course ('course_code') to 'target_date' and/or 'target_session'.
- CHANGE_HALL: change hall ('target_hall_code') for one course ('course_code').
- SWAP_INVIGILATOR: replace lecturer on 'course_code' using IDs or names.
- UNSUPPORTED: unclear or unsupported request.

Sessions: "08:30 AM - 11:30 AM", "09:30 AM - 12:30 PM", "10:30 AM - 01:30 PM", "11:30 AM - 02:30 PM", "02:30 PM - 05:30 PM".
Courses: ${JSON.stringify(coursesRes.rows)}
Halls: ${JSON.stringify(hallsRes.rows)}
Dates: ${JSON.stringify(datesRes.rows)}
Lecturers: ${JSON.stringify(lecturersRes.rows)}
`;

  let response;
  try {
    response = await generateWithRetry({
      model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
      contents: `${systemContext}\n\nCommand: "${command}"`,
      config: {
        responseMimeType: "application/json",
        responseSchema: commandSchema,
        temperature: 0.1,
      },
    });
  } catch (aiErr) {
    const msg = String(aiErr?.message || "");
    if (
      aiErr?.status === 503 ||
      msg.includes("503") ||
      msg.includes("UNAVAILABLE")
    ) {
      return next(
        new customError("AI parser busy, try again in a few seconds.", 503),
      );
    }
    return next(aiErr);
  }

  const parsed = JSON.parse(response.text);
  if (parsed.action === "UNSUPPORTED") {
    return next(
      new customError(
        parsed.reason ||
          "Unsupported command. Try swapping courses, moving an exam, changing hall_code, or swapping an invigilator.",
        400,
      ),
    );
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    let adjustmentLog = null;

    if (parsed.action === "SWAP_COURSES") {
      const courseA = coursesRes.rows.find(
        (c) =>
          c.course_code.toLowerCase() ===
          (parsed.course_code || "").trim().toLowerCase(),
      );
      const courseB = coursesRes.rows.find(
        (c) =>
          c.course_code.toLowerCase() ===
          (parsed.second_course_code || "").trim().toLowerCase(),
      );
      if (!courseA || !courseB) {
        throw new customError("One or both courses were not found.", 404);
      }

      const [schedARes, schedBRes] = await Promise.all([
        client.query(
          "SELECT * FROM exam_schedules WHERE course_id = $1 ORDER BY id ASC",
          [courseA.id],
        ),
        client.query(
          "SELECT * FROM exam_schedules WHERE course_id = $1 ORDER BY id ASC",
          [courseB.id],
        ),
      ]);
      if (!schedARes.rows.length || !schedBRes.rows.length) {
        throw new customError(
          "Both courses must be scheduled before swapping.",
          400,
        );
      }

      const slotA = schedARes.rows[0];
      const slotB = schedBRes.rows[0];

      const occupiedRes = await client.query(
        "SELECT hall_id FROM exam_schedules WHERE exam_date = $1 AND session_time = $2 AND hall_id IS NOT NULL",
        [slotB.exam_date, slotB.session_time],
      );
      const occupiedIds = new Set(
        occupiedRes.rows.map((r) => Number(r.hall_id)),
      );
      const stagingHall = hallsRes.rows.find(
        (h) => !occupiedIds.has(Number(h.id)),
      );
      if (!stagingHall) {
        throw new customError(
          "No free staging hall available to complete swap safely.",
          409,
        );
      }

      await client.query(
        "UPDATE exam_schedules SET exam_date = $1, session_time = $2, hall_id = $3 WHERE id = $4",
        [slotB.exam_date, slotB.session_time, stagingHall.id, slotA.id],
      );
      await client.query(
        "UPDATE exam_schedules SET exam_date = $1, session_time = $2, hall_id = $3 WHERE id = $4",
        [slotA.exam_date, slotA.session_time, slotA.hall_id, slotB.id],
      );
      await client.query(
        "UPDATE invigilation_assignments SET exam_date = $1, session_time = $2, hall_id = $3 WHERE course_id = $4",
        [slotA.exam_date, slotA.session_time, slotA.hall_id, courseB.id],
      );
      await client.query(
        "UPDATE exam_schedules SET exam_date = $1, session_time = $2, hall_id = $3 WHERE id = $4",
        [slotB.exam_date, slotB.session_time, slotB.hall_id, slotA.id],
      );
      await client.query(
        "UPDATE invigilation_assignments SET exam_date = $1, session_time = $2, hall_id = $3 WHERE course_id = $4",
        [slotB.exam_date, slotB.session_time, slotB.hall_id, courseA.id],
      );
      adjustmentLog = {
        entity: `${courseA.course_code} / ${courseB.course_code}`,
        action: `Swapped ${courseA.course_code} (${slotA.exam_date} ${slotA.session_time}) with ${courseB.course_code} (${slotB.exam_date} ${slotB.session_time})`,
        source: "NLP Command",
        rawCommand: command,
      };
    }

    if (
      parsed.action === "RESCHEDULE_EXAM" ||
      parsed.action === "CHANGE_HALL"
    ) {
      const course = coursesRes.rows.find(
        (c) =>
          c.course_code.toLowerCase() ===
          (parsed.course_code || "").trim().toLowerCase(),
      );
      if (!course) {
        throw new customError(
          `Course "${parsed.course_code || ""}" not found.`,
          404,
        );
      }

      const hall = parsed.target_hall_code
        ? hallsRes.rows.find(
            (h) =>
              h.hall_code.toLowerCase() ===
              parsed.target_hall_code.trim().toLowerCase(),
          )
        : null;
      if (parsed.target_hall_code && !hall) {
        throw new customError(
          `Hall "${parsed.target_hall_code}" not found.`,
          404,
        );
      }

      const sCols = [];
      const sVals = [];
      let sIdx = 1;
      const iCols = [];
      const iVals = [];
      let iIdx = 1;

      if (parsed.target_date) {
        sCols.push(`exam_date = $${sIdx++}`);
        sVals.push(parsed.target_date);
        iCols.push(`exam_date = $${iIdx++}`);
        iVals.push(parsed.target_date);
      }
      if (parsed.target_session) {
        sCols.push(`session_time = $${sIdx++}`);
        sVals.push(parsed.target_session);
        iCols.push(`session_time = $${iIdx++}`);
        iVals.push(parsed.target_session);
      }
      if (hall) {
        sCols.push(`hall_id = $${sIdx++}`);
        sVals.push(hall.id);
        iCols.push(`hall_id = $${iIdx++}`);
        iVals.push(hall.id);
      }
      if (!sCols.length) {
        throw new customError(
          "Specify a valid date, session, or hall_code.",
          400,
        );
      }

      sVals.push(course.id);
      await client.query(
        `UPDATE exam_schedules SET ${sCols.join(", ")} WHERE course_id = $${sIdx}`,
        sVals,
      );

      if (iCols.length) {
        iVals.push(course.id);
        await client.query(
          `UPDATE invigilation_assignments SET ${iCols.join(", ")} WHERE course_id = $${iIdx}`,
          iVals,
        );
      }

      const changes = [];
      if (parsed.target_date) changes.push(`date to ${parsed.target_date}`);
      if (parsed.target_session)
        changes.push(`session to ${parsed.target_session}`);
      if (hall) changes.push(`hall to ${hall.hall_code}`);

      adjustmentLog = {
        entity: course.course_code,
        action: `${parsed.action === "CHANGE_HALL" ? "Shifted" : "Rescheduled"} ${changes.join(", ")}${parsed.reason ? ` (${parsed.reason})` : ""}`,
        source: "NLP Command",
        rawCommand: command,
      };
    }

    if (parsed.action === "SWAP_INVIGILATOR") {
      const course = coursesRes.rows.find(
        (c) =>
          c.course_code.toLowerCase() ===
          (parsed.course_code || "").trim().toLowerCase(),
      );
      if (!course) {
        throw new customError(
          `Course "${parsed.course_code || ""}" not found.`,
          404,
        );
      }

      const oldLecId = resolveLecturerId(
        lecturersRes.rows,
        parsed.old_lecturer_id,
        parsed.old_lecturer_name,
      );
      const newLecId = resolveLecturerId(
        lecturersRes.rows,
        parsed.new_lecturer_id,
        parsed.new_lecturer_name,
      );
      if (!oldLecId || !newLecId) {
        throw new customError("Could not resolve both lecturers.", 404);
      }

      const swapRes = await client.query(
        "UPDATE invigilation_assignments SET lecturer_id = $1 WHERE course_id = $2 AND lecturer_id = $3",
        [newLecId, course.id, oldLecId],
      );
      if (swapRes.rowCount === 0) {
        throw new customError(
          "Current lecturer is not assigned to this course.",
          404,
        );
      }
      const oldName =
        lecturersRes.rows.find((l) => Number(l.id) === oldLecId)?.name ||
        `Lecturer #${oldLecId}`;
      const newName =
        lecturersRes.rows.find((l) => Number(l.id) === newLecId)?.name ||
        `Lecturer #${newLecId}`;

      adjustmentLog = {
        entity: course.course_code,
        action: `Swapped invigilator from ${oldName} to ${newName}`,
        source: "NLP Command",
        rawCommand: command,
      };
    }

    const [updatedSchedules, allCourses, allHalls, updatedInvigilations] =
      await Promise.all([
        client.query("SELECT * FROM exam_schedules"),
        client.query("SELECT * FROM courses"),
        client.query("SELECT * FROM halls"),
        client.query("SELECT * FROM invigilation_assignments"),
      ]);

    const audit = validateTimetable({
      ExamTimeTable: updatedSchedules.rows,
      courses: allCourses.rows,
      halls: allHalls.rows,
      invigilatorAssignments: updatedInvigilations.rows,
    });

    if (!audit.isValid) {
      await client.query("ROLLBACK");
      const formattedViolations = (audit.violations || []).map((v) => ({
        violations: extractViolationMessage(v),
        status: "Conflict",
      }));
      return res.status(409).json({
        status: "conflict",
        message: `Command rejected: ${extractViolationMessage(audit.violations?.[0])}`,
        data: { parsed_intent: parsed, violations: formattedViolations },
      });
    }

    let savedAdjustment = null;
    if (adjustmentLog) {
      savedAdjustment = await logAlgorithmAdjustment(client, adjustmentLog);
    }

    await client.query("COMMIT");
    return res.status(200).json({
      status: "success",
      message: "Timetable updated successfully via NLP command.",
      data: { parsed_intent: parsed },
    });
  } catch (err) {
    await client.query("ROLLBACK");
    if (err?.code === "23505") {
      const msg =
        "Hall already occupied for the selected exam date and session.";
      return res.status(409).json({
        status: "conflict",
        message: `Command rejected: ${msg}`,
        data: {
          parsed_intent: parsed,
          violations: [{ violations: msg, status: "Conflict" }],
        },
      });
    }
    return next(err);
  } finally {
    client.release();
  }
});
