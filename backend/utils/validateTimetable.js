const SESSION_RANGES = {
  "08:30 AM - 11:30 AM": { start: 510, end: 690 },
  "09:30 AM - 12:30 PM": { start: 570, end: 750 },
  "10:30 AM - 01:30 PM": { start: 630, end: 810 },
  "11:30 AM - 02:30 PM": { start: 690, end: 870 },
  "02:30 PM - 05:30 PM": { start: 870, end: 1050 },
};

const GENERAL_PREFIXES = ["GST", "GNS", "ENT"];

// True collisions remain hard blockers (isValid = false)
const HARD_CONSTRAINTS = new Set([
  "DATA_INTEGRITY",
  "NO_SUNDAY_EXAMS",
  "HALL_DOUBLE_BOOKING",
  "COHORT_SIMULTANEOUS_CLASH",
  "INVIGILATOR_DOUBLE_BOOKING",
]);

function isOverlap(slotA, slotB) {
  return slotA.start < slotB.end && slotB.start < slotA.end;
}

function isGeneral(course) {
  if (course.isgeneral === true || course.is_general === true) return true;
  const code = (course.course_code || "").trim().toUpperCase();
  return GENERAL_PREFIXES.some((prefix) => code.startsWith(prefix));
}

function getCohortKey(course) {
  return `${Number(course.department_id)}_${Number(course.course_level)}`;
}

function toDateKey(rawDate) {
  if (!rawDate) return "";
  if (rawDate instanceof Date) {
    if (Number.isNaN(rawDate.getTime())) return "";
    const y = rawDate.getFullYear();
    const m = String(rawDate.getMonth() + 1).padStart(2, "0");
    const d = String(rawDate.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  const match = String(rawDate).match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : String(rawDate).trim();
}

function isSundayDate(rawDate, daysOfWeek) {
  if (daysOfWeek === "Sunday") return true;
  const key = toDateKey(rawDate);
  const match = key.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return false;
  const [, y, m, d] = match.map(Number);
  return new Date(y, m - 1, d).getDay() === 0;
}

function validateTimetable({
  ExamTimeTable = [],
  courses = [],
  halls = [],
  invigilatorAssignments = [],
  options = {},
}) {
  const { strictMode = false } = options;
  const findings = [];

  const courseMap = new Map(courses.map((c) => [Number(c.id), c]));
  const hallMap = new Map(halls.map((h) => [Number(h.id), h]));

  const courseEvents = new Map();
  const hallUsage = new Map();

  for (const row of ExamTimeTable) {
    const courseId = Number(row.course_id);
    const hallId = Number(row.hall_id);
    const dateKey = toDateKey(row.exam_date);

    const course = courseMap.get(courseId);
    const hall = hallMap.get(hallId);
    const range = SESSION_RANGES[row.session_time];

    if (!course || !hall || !range) {
      findings.push({
        constraint: "DATA_INTEGRITY",
        severity: "hard",
        message: `Invalid course (${row.course_id}), hall (${row.hall_id}), or session (${row.session_time})`,
      });
      continue;
    }

    if (isSundayDate(row.exam_date, row.days_of_week)) {
      findings.push({
        constraint: "NO_SUNDAY_EXAMS",
        severity: "hard",
        message: `${course.course_code} scheduled on Sunday (${dateKey || row.exam_date})`,
      });
    }

    if (Number(row.allocated_students) > Number(hall.exam_capacity)) {
      findings.push({
        constraint: "HALL_CAPACITY_EXCEEDED",
        severity: "soft",
        message: `${course.course_code} assigned ${row.allocated_students} students to ${hall.hall_code} (max ${hall.exam_capacity})`,
      });
    }

    const hallKey = `${dateKey}_${hallId}`;
    if (!hallUsage.has(hallKey)) hallUsage.set(hallKey, []);
    hallUsage.get(hallKey).push({
      courseCode: course.course_code,
      hallCode: hall.hall_code,
      date: dateKey,
      ...range,
    });

    if (!courseEvents.has(courseId)) {
      courseEvents.set(courseId, {
        course,
        exam_date: dateKey,
        day_number: Number(row.day_number),
        session_time: row.session_time,
        range,
        totalAllocated: 0,
      });
    }
    courseEvents.get(courseId).totalAllocated += Number(
      row.allocated_students || 0,
    );
  }

  for (const event of courseEvents.values()) {
    if (event.totalAllocated < Number(event.course.total_enrolled || 0)) {
      findings.push({
        constraint: "INCOMPLETE_SEAT_ALLOCATION",
        severity: "soft",
        message: `${event.course.course_code} seated ${event.totalAllocated}/${event.course.total_enrolled} students`,
      });
    }
  }

  for (const bookings of hallUsage.values()) {
    for (let i = 0; i < bookings.length; i++) {
      for (let j = i + 1; j < bookings.length; j++) {
        if (isOverlap(bookings[i], bookings[j])) {
          findings.push({
            constraint: "HALL_DOUBLE_BOOKING",
            severity: "hard",
            message: `${bookings[i].hallCode} double-booked on ${bookings[i].date} between ${bookings[i].courseCode} and ${bookings[j].courseCode}`,
          });
        }
      }
    }
  }

  const cohortDays = new Map();
  const generalDays = new Map();

  for (const event of courseEvents.values()) {
    const level = Number(event.course.course_level);
    const genKey = `${level}_${event.day_number}`;

    if (isGeneral(event.course)) {
      if (!generalDays.has(genKey)) generalDays.set(genKey, []);
      generalDays.get(genKey).push(event);
    }

    const cKey = getCohortKey(event.course);
    if (!cohortDays.has(cKey)) cohortDays.set(cKey, new Map());
    const dayMap = cohortDays.get(cKey);
    if (!dayMap.has(event.day_number)) dayMap.set(event.day_number, []);
    dayMap.get(event.day_number).push(event);
  }

  for (const event of courseEvents.values()) {
    const level = Number(event.course.course_level);
    const genEventsToday =
      generalDays.get(`${level}_${event.day_number}`) || [];

    if (!isGeneral(event.course) && genEventsToday.length > 0) {
      findings.push({
        constraint: "GENERAL_COURSE_CLASH",
        severity: "soft",
        message: `Level ${level} has general course ${genEventsToday[0].course.course_code} and departmental course ${event.course.course_code} on Day ${event.day_number}`,
      });
    }
  }

  for (const [cohortKey, dayMap] of cohortDays.entries()) {
    for (const [dayNum, events] of dayMap.entries()) {
      // Aligned with fallback passes in GenerateTimetable (up to 3/day on relaxed runs)
      if (events.length > 3) {
        findings.push({
          constraint: "MAX_DAILY_EXAMS_EXCEEDED",
          severity: "soft",
          message: `Cohort ${cohortKey} has ${events.length} exams on Day ${dayNum} (preferred max: 2, relaxed max: 3)`,
        });
      }

      for (let i = 0; i < events.length; i++) {
        for (let j = i + 1; j < events.length; j++) {
          const a = events[i];
          const b = events[j];

          if (isOverlap(a.range, b.range)) {
            findings.push({
              constraint: "COHORT_SIMULTANEOUS_CLASH",
              severity: "hard",
              message: `Cohort ${cohortKey} has overlapping exams ${a.course.course_code} and ${b.course.course_code} on Day ${dayNum}`,
            });
          } else {
            const breakMinutes = Math.max(
              b.range.start - a.range.end,
              a.range.start - b.range.end,
            );
            if (breakMinutes < 120) {
              findings.push({
                constraint: "INSUFFICIENT_REST_BUFFER",
                severity: "soft",
                message: `Cohort ${cohortKey} only has ${breakMinutes} mins rest between ${a.course.course_code} and ${b.course.course_code} on Day ${dayNum} (preferred min 120 mins)`,
              });
            }
          }
        }
      }
    }
  }

  const lecturerBookings = new Map();
  for (const assign of invigilatorAssignments) {
    const range = SESSION_RANGES[assign.session_time];
    if (!range) continue;
    const dateKey = toDateKey(assign.exam_date);
    const lecturerId = Number(assign.lecturer_id);
    const key = `${dateKey}_${lecturerId}`;
    if (!lecturerBookings.has(key)) lecturerBookings.set(key, []);
    lecturerBookings.get(key).push({ ...assign, exam_date: dateKey, ...range });
  }

  for (const slots of lecturerBookings.values()) {
    for (let i = 0; i < slots.length; i++) {
      for (let j = i + 1; j < slots.length; j++) {
        if (isOverlap(slots[i], slots[j])) {
          findings.push({
            constraint: "INVIGILATOR_DOUBLE_BOOKING",
            severity: "hard",
            message: `Lecturer ${slots[i].lecturer_id} assigned to two overlapping venues on ${slots[i].exam_date}`,
          });
        }
      }
    }
  }

  const hardViolations = findings.filter((f) =>
    HARD_CONSTRAINTS.has(f.constraint),
  );
  const softWarnings = findings.filter(
    (f) => !HARD_CONSTRAINTS.has(f.constraint),
  );

  const blockingViolations = strictMode ? findings : hardViolations;

  return {
    isValid: blockingViolations.length === 0,
    totalScheduledCourses: courseEvents.size,
    violationCount: blockingViolations.length,
    warningCount: softWarnings.length,
    violations: blockingViolations,
    warnings: softWarnings,
  };
}

module.exports = validateTimetable;
