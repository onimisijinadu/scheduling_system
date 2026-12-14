const xlsx = require("xlsx");
const pool = require("../config/database");
const AsyncErrorHandler = require("../utils/asyncErrorHandler");
const customError = require("../utils/customError");

const normalizeHeader = (val) =>
  String(val || "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .trim();

const normalizeCode = (code) =>
  String(code || "")
    .toUpperCase()
    .replace(/\s+/g, "")
    .trim();

// Infers 100 / 200 / 300 / 400 from codes like "CSC301" or "CBS3205"
const inferCourseLevel = (code) => {
  const match = normalizeCode(code).match(/[A-Z]+(\d)/);
  if (!match) return 100;
  const digit = Number(match[1]);
  if (digit >= 1 && digit <= 6) return digit * 100;
  return 100;
};

// Infers semester from code pattern if needed, defaulting to "First"
const inferSemester = (code, fallback = "First") => {
  const digits = normalizeCode(code).replace(/^[A-Z]+/, "");
  // In many Nigerian curricula, odd trailing digit = First semester, even = Second
  const lastDigit = Number(digits.slice(-1));
  if (!Number.isNaN(lastDigit)) {
    return lastDigit % 2 === 0 ? "Second" : "First";
  }
  return fallback;
};

exports.uploadCoursesFromExcel = AsyncErrorHandler(async (req, res, next) => {
  if (!req.file || !req.file.buffer) {
    return next(
      new customError("Please attach an Excel file (.xlsx or .xls).", 400),
    );
  }

  // Optional controls from request body/query
  const createMissing =
    req.body?.createMissing === undefined
      ? true
      : String(req.body.createMissing) === "true";
  const defaultDepartmentId = Number(req.body?.department_id) || 7;
  const defaultSemester = req.body?.semester === "Second" ? "Second" : "First";

  const workbook = xlsx.read(req.file.buffer, { type: "buffer" });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const rows = xlsx.utils.sheet_to_json(sheet, { header: 1, defval: "" });

  // Locate header row containing Course and No of Students
  let headerRowIndex = -1;
  let colMap = {};

  for (let i = 0; i < rows.length; i++) {
    const cells = rows[i].map(normalizeHeader);
    const courseIdx = cells.findIndex(
      (h) => h === "course" || h === "coursecode",
    );
    const titleIdx = cells.findIndex(
      (h) => h === "title" || h === "coursetitle",
    );
    const studentsIdx = cells.findIndex(
      (h) =>
        h === "noofstudents" ||
        h === "students" ||
        h === "enrolment" ||
        h === "totalenrolled",
    );

    if (courseIdx !== -1 && studentsIdx !== -1) {
      headerRowIndex = i;
      colMap = { courseIdx, titleIdx, studentsIdx };
      break;
    }
  }

  if (headerRowIndex === -1) {
    return next(
      new customError(
        "Could not find header row with 'Course' and 'No of Students' columns.",
        400,
      ),
    );
  }

  // Sum student enrolment across programmes per unique course code
  const courseTotals = new Map();

  for (let r = headerRowIndex + 1; r < rows.length; r++) {
    const row = rows[r];
    const code = normalizeCode(row[colMap.courseIdx]);
    const title =
      colMap.titleIdx !== -1 ? String(row[colMap.titleIdx] || "").trim() : "";
    const count = Number(String(row[colMap.studentsIdx] || "").trim());

    if (!code || Number.isNaN(count)) continue;

    if (!courseTotals.has(code)) {
      courseTotals.set(code, {
        course_code: code,
        course_title: title,
        total_enrolled: 0,
      });
    }

    const entry = courseTotals.get(code);
    entry.total_enrolled += count;
    if (!entry.course_title && title) {
      entry.course_title = title;
    }
  }

  const excelCourses = Array.from(courseTotals.values());
  if (excelCourses.length === 0) {
    return next(
      new customError("No valid course enrolment rows found in file.", 400),
    );
  }

  const client = await pool.connect();
  let updatedCount = 0;
  let insertedCount = 0;
  const unmatchedCodes = [];

  try {
    await client.query("BEGIN");

    // Load current DB courses once so we can match exact or slash-combined codes
    const existingRes = await client.query(
      "SELECT id, course_code, course_title FROM courses",
    );

    const findMatchingDbCourse = (excelCode) => {
      // 1. Exact normalized match
      const exact = existingRes.rows.find(
        (dbRow) => normalizeCode(dbRow.course_code) === excelCode,
      );
      if (exact) return exact;

      // 2. Slash-separated match (e.g., DB has "SWE1304/CST1304", Excel has "SWE1304")
      return existingRes.rows.find((dbRow) => {
        const parts = normalizeCode(dbRow.course_code)
          .split("/")
          .map((p) => p.trim());
        return parts.includes(excelCode);
      });
    };

    for (const item of excelCourses) {
      const matched = findMatchingDbCourse(item.course_code);

      if (matched) {
        await client.query(
          `UPDATE courses
           SET total_enrolled = $1,
               course_title = COALESCE(NULLIF($2, ''), course_title)
           WHERE id = $3`,
          [item.total_enrolled, item.course_title, matched.id],
        );
        updatedCount++;
      } else if (createMissing) {
        await client.query(
          `INSERT INTO courses (
             course_code,
             course_title,
             course_level,
             course_unit,
             total_enrolled,
             department_id,
             semester,
             isgeneral
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [
            item.course_code,
            item.course_title || item.course_code,
            inferCourseLevel(item.course_code),
            2, // default course_unit
            item.total_enrolled,
            defaultDepartmentId,
            inferSemester(item.course_code, defaultSemester),
            false,
          ],
        );
        insertedCount++;
      } else {
        unmatchedCodes.push(item.course_code);
      }
    }

    await client.query("COMMIT");

    return res.status(200).json({
      status: "success",
      message: `Synced ${excelCourses.length} Excel courses (${updatedCount} updated, ${insertedCount} inserted).`,
      data: {
        total_excel_courses: excelCourses.length,
        updated: updatedCount,
        inserted: insertedCount,
        unmatched_skipped: unmatchedCodes.length,
      },
    });
  } catch (err) {
    await client.query("ROLLBACK");
    return next(err);
  } finally {
    client.release();
  }
});
