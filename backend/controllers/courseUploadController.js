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
    .replace(/^BUK-/, "")
    .trim();

const cleanTitle = (title) =>
  String(title || "")
    .replace(/[\u200E\u200F\u202A-\u202E]/g, "")
    .replace(/\s+/g, " ")
    .trim();

const inferCourseLevel = (code) => {
  const match = normalizeCode(code).match(/^[A-Z]+(\d)/);
  if (!match) return 100;
  const digit = Number(match[1]);
  return digit >= 1 && digit <= 6 ? digit * 100 : 100;
};

const detectSemester = (rows, filename, explicitSemester) => {
  if (explicitSemester === "First" || explicitSemester === "Second") {
    return explicitSemester;
  }
  const topText = [
    filename || "",
    ...rows
      .slice(0, 6)
      .flat()
      .map((c) => String(c || "")),
  ]
    .join(" ")
    .toLowerCase();

  if (topText.includes("2nd") || topText.includes("second")) return "Second";
  return "First";
};

exports.uploadCoursesFromExcel = AsyncErrorHandler(async (req, res, next) => {
  if (!req.file || !req.file.buffer) {
    return next(
      new customError("Please attach an Excel file (.xlsx or .xls).", 400),
    );
  }

  const workbook = xlsx.read(req.file.buffer, { type: "buffer" });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows = xlsx.utils.sheet_to_json(sheet, { header: 1, defval: "" });

  const semester = detectSemester(
    rows,
    req.file.originalname,
    req.body?.semester,
  );
  const explicitDeptId = Number(req.body?.department_id) || null;
  const createMissing =
    req.body?.createMissing === undefined
      ? true
      : String(req.body.createMissing) === "true";

  // Find the header row ("Course" and "No of Students")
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
        "Could not find 'Course' and 'No of Students' columns in the Excel file.",
        400,
      ),
    );
  }

  // Collapse multi-programme rows into unique courses with summed total_enrolled
  const courseMap = new Map();

  for (let r = headerRowIndex + 1; r < rows.length; r++) {
    const row = rows[r];
    const code = normalizeCode(row[colMap.courseIdx]);
    const rawCount = String(row[colMap.studentsIdx] ?? "").trim();

    if (!code || rawCount === "" || Number.isNaN(Number(rawCount))) continue;

    const count = Number(rawCount);
    const title =
      colMap.titleIdx !== -1 ? cleanTitle(row[colMap.titleIdx]) : "";

    if (!courseMap.has(code)) {
      courseMap.set(code, {
        course_code: code,
        course_title: title,
        total_enrolled: 0,
        programmeCount: 0,
      });
    }

    const entry = courseMap.get(code);
    entry.total_enrolled += count;
    entry.programmeCount += 1;
    if (!entry.course_title && title) entry.course_title = title;
  }

  const coursesList = Array.from(courseMap.values());
  if (coursesList.length === 0) {
    return next(
      new customError(
        "No valid course enrolment rows found in the sheet.",
        400,
      ),
    );
  }

  const client = await pool.connect();
  let updated = 0;
  let inserted = 0;

  try {
    await client.query("BEGIN");

    // Load valid departments from DB instead of hardcoding an ID like 7
    const deptRes = await client.query(
      "SELECT id, code FROM departments ORDER BY id ASC",
    );

    if (deptRes.rows.length === 0) {
      await client.query("ROLLBACK");
      return next(
        new customError(
          "No departments exist in the database. Please add a department first.",
          400,
        ),
      );
    }

    const deptCodeMap = new Map(
      deptRes.rows.map((d) => [String(d.code).toUpperCase().trim(), d.id]),
    );

    const hasValidExplicitDept =
      explicitDeptId && deptRes.rows.some((d) => d.id === explicitDeptId);

    const fallbackDeptId = hasValidExplicitDept
      ? explicitDeptId
      : deptRes.rows[0].id;

    const resolveDepartmentId = (courseCode) => {
      if (hasValidExplicitDept) {
        return explicitDeptId;
      }
      const prefix = normalizeCode(courseCode).match(/^[A-Z]+/)?.[0] || "";
      return deptCodeMap.get(prefix) || fallbackDeptId;
    };

    const dbCoursesRes = await client.query(
      "SELECT id, course_code FROM courses",
    );

    const findMatch = (excelCode) => {
      const exact = dbCoursesRes.rows.find(
        (c) => normalizeCode(c.course_code) === excelCode,
      );
      if (exact) return exact;

      return dbCoursesRes.rows.find((c) =>
        normalizeCode(c.course_code)
          .split("/")
          .some((part) => part.trim() === excelCode),
      );
    };

    for (const item of coursesList) {
      const existing = findMatch(item.course_code);

      if (existing) {
        await client.query(
          `UPDATE courses
           SET total_enrolled = $1,
               course_title = COALESCE(NULLIF($2, ''), course_title)
           WHERE id = $3`,
          [item.total_enrolled, item.course_title, existing.id],
        );
        updated++;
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
            2,
            item.total_enrolled,
            resolveDepartmentId(item.course_code),
            semester,
            item.programmeCount >= 3, // Courses taken across 3+ programmes marked general
          ],
        );
        inserted++;
      }
    }

    await client.query("COMMIT");

    return res.status(200).json({
      status: "success",
      message: `Synced ${coursesList.length} courses for ${semester} semester (${updated} updated, ${inserted} added).`,
      data: {
        semester,
        total_courses: coursesList.length,
        updated,
        inserted,
      },
    });
  } catch (err) {
    await client.query("ROLLBACK");
    return next(err);
  } finally {
    client.release();
  }
});
