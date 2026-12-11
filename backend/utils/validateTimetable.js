const SESSION_RANGES = {
  "08:30 AM - 11:30 AM": { start: 510, end: 690 },
  "09:30 AM - 12:30 PM": { start: 570, end: 750 },
  "10:30 AM - 01:30 PM": { start: 630, end: 810 },
  "11:30 AM - 02:30 PM": { start: 690, end: 870 },
  "02:30 PM - 05:30 PM": { start: 870, end: 1050 },
};

const GENERAL_PREFIXES = ["GST", "GNS", "ENT"];

function isOverlap(slotA, slotB) {
  return slotA.start < slotB.end && slotB.start < slotA.end;
}

function isGeneral(course) {
  if (course.isgeneral === true || course.is_general === true) return true;
  const code = (course.course_code || "").trim().toUpperCase();
  return GENERAL_PREFIXES.some((prefix) => code.startsWith(prefix));
}

function getCohortKey(course) {
  return `${course.department_id}_${Number(course.course_level)}`;
}

function validateTimetable({
  ExamTimeTable,
  courses,
  halls,
  invigilatorAssignments = [],
}) {
  const violations = [];

  const courseMap = new Map(courses.map((c) => [c.id, c]));
  const hallMap = new Map(halls.map((h) => [h.id, h]));

  // Collapse multi-hall splits into unique course exam events
  const courseEvents = new Map();
  // Track hall usage per date: Map<"date_hallId", Array<{ courseCode, start, end, allocated, capacity }>>
  const hallUsage = new Map();

  for (const row of ExamTimeTable) {
    const course = courseMap.get(row.course_id);
    const hall = hallMap.get(row.hall_id);
    const range = SESSION_RANGES[row.session_time];

    if (!course || !hall || !range) {
      violations.push({
        constraint: "DATA_INTEGRITY",
        message: `Invalid course (${row.course_id}), hall (${row.hall_id}), or session (${row.session_time})`,
      });
      continue;
    }

    // Check Sunday constraint
    if (
      row.days_of_week === "Sunday" ||
      new Date(row.exam_date).getUTCDay() === 0
    ) {
      violations.push({
        constraint: "NO_SUNDAY_EXAMS",
        message: `${course.course_code} scheduled on Sunday (${row.exam_date})`,
      });
    }

    // Hard Constraint 2a: Individual hall capacity check
    if (Number(row.allocated_students) > Number(hall.exam_capacity)) {
      violations.push({
        constraint: "HALL_CAPACITY_EXCEEDED",
        message: `${course.course_code} assigned ${row.allocated_students} students to ${hall.hall_code} (max ${hall.exam_capacity})`,
      });
    }

    // Track hall interval bookings
    const hallKey = `${row.exam_date}_${row.hall_id}`;
    if (!hallUsage.has(hallKey)) hallUsage.set(hallKey, []);
    hallUsage.get(hallKey).push({
      courseCode: course.course_code,
      hallCode: hall.hall_code,
      date: row.exam_date,
      ...range,
    });

    // Group rows by course_id to verify total seat allocation & cohort clashes
    if (!courseEvents.has(row.course_id)) {
      courseEvents.set(row.course_id, {
        course,
        exam_date: row.exam_date,
        day_number: row.day_number,
        session_time: row.session_time,
        range,
        totalAllocated: 0,
      });
    }
    courseEvents.get(row.course_id).totalAllocated += Number(
      row.allocated_students,
    );
  }

  // Hard Constraint 2b: Every scheduled course must seat 100% of enrolled students & have zero hall double-bookings
  for (const event of courseEvents.values()) {
    if (event.totalAllocated < Number(event.course.total_enrolled)) {
      violations.push({
        constraint: "INCOMPLETE_SEAT_ALLOCATION",
        message: `${event.course.course_code} seated ${event.totalAllocated}/${event.course.total_enrolled} students`,
      });
    }
  }

  for (const bookings of hallUsage.values()) {
    for (let i = 0; i < bookings.length; i++) {
      for (let j = i + 1; j < bookings.length; j++) {
        if (isOverlap(bookings[i], bookings[j])) {
          violations.push({
            constraint: "HALL_DOUBLE_BOOKING",
            message: `${bookings[i].hallCode} double-booked on ${bookings[i].date} between ${bookings[i].courseCode} and ${bookings[j].courseCode}`,
          });
        }
      }
    }
  }

  // Hard Constraints 1 & 3: Student cohort clashes, general-course conflicts, max 2/day, and >= 2hr rest buffer
  const cohortDays = new Map(); // Map<cohortKey, Map<dayNumber, Array<event>>>
  const generalDays = new Map(); // Map<"level_dayNumber", Array<event>>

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

  // Verify no departmental course shares a day with a General course at the same level
  for (const event of courseEvents.values()) {
    const level = Number(event.course.course_level);
    const genEventsToday =
      generalDays.get(`${level}_${event.day_number}`) || [];

    if (!isGeneral(event.course) && genEventsToday.length > 0) {
      violations.push({
        constraint: "GENERAL_COURSE_CLASH",
        message: `Level ${level} has general course ${genEventsToday[0].course.course_code} and departmental course ${event.course.course_code} on Day ${event.day_number}`,
      });
    }
  }

  // Verify per-cohort daily limits & 120-minute rest buffer
  for (const [cohortKey, dayMap] of cohortDays.entries()) {
    for (const [dayNum, events] of dayMap.entries()) {
      if (events.length > 2) {
        violations.push({
          constraint: "MAX_DAILY_EXAMS_EXCEEDED",
          message: `Cohort ${cohortKey} has ${events.length} exams on Day ${dayNum} (max allowed: 2)`,
        });
      }

      for (let i = 0; i < events.length; i++) {
        for (let j = i + 1; j < events.length; j++) {
          const a = events[i];
          const b = events[j];

          if (isOverlap(a.range, b.range)) {
            violations.push({
              constraint: "COHORT_SIMULTANEOUS_CLASH",
              message: `Cohort ${cohortKey} has overlapping exams ${a.course.course_code} and ${b.course.course_code} on Day ${dayNum}`,
            });
          } else {
            const breakMinutes = Math.max(
              b.range.start - a.range.end,
              a.range.start - b.range.end,
            );
            if (breakMinutes < 120) {
              violations.push({
                constraint: "INSUFFICIENT_REST_BUFFER",
                message: `Cohort ${cohortKey} only has ${breakMinutes} mins rest between ${a.course.course_code} and ${b.course.course_code} on Day ${dayNum} (min 120 mins)`,
              });
            }
          }
        }
      }
    }
  }

  // Hard Constraint 4: Invigilator simultaneous venue conflict check (if assignments are passed)
  const lecturerBookings = new Map();
  for (const assign of invigilatorAssignments) {
    const range = SESSION_RANGES[assign.session_time];
    if (!range) continue;
    const key = `${assign.exam_date}_${assign.lecturer_id}`;
    if (!lecturerBookings.has(key)) lecturerBookings.set(key, []);
    lecturerBookings.get(key).push({ ...assign, ...range });
  }

  for (const slots of lecturerBookings.values()) {
    for (let i = 0; i < slots.length; i++) {
      for (let j = i + 1; j < slots.length; j++) {
        if (isOverlap(slots[i], slots[j])) {
          violations.push({
            constraint: "INVIGILATOR_DOUBLE_BOOKING",
            message: `Lecturer ${slots[i].lecturer_id} assigned to two overlapping venues on ${slots[i].exam_date}`,
          });
        }
      }
    }
  }

  return {
    isValid: violations.length === 0,
    totalScheduledCourses: courseEvents.size,
    violationCount: violations.length,
    violations,
  };
}

module.exports = validateTimetable;
