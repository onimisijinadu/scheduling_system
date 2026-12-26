const SESSIONS = [
  { label: "08:30 AM - 11:30 AM", start: 510, end: 690 },
  { label: "09:30 AM - 12:30 PM", start: 570, end: 750 },
  { label: "10:30 AM - 01:30 PM", start: 630, end: 810 },
  { label: "11:30 AM - 02:30 PM", start: 690, end: 870 },
  { label: "02:30 PM - 05:30 PM", start: 870, end: 1050 },
];

const SESSION_RANGES = Object.fromEntries(
  SESSIONS.map((s) => [s.label, { start: s.start, end: s.end }]),
);

const daysOfWeek = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const GENERAL_PREFIXES = ["GST", "GNS", "ENT"];
const MIN_SAME_DAY_BREAK_MINUTES = 120;

function isTimeOverlapping(slotA, slotB) {
  return slotA.start < slotB.end && slotB.start < slotA.end;
}

function hasSufficientBreak(
  slotA,
  slotB,
  minBreak = MIN_SAME_DAY_BREAK_MINUTES,
) {
  return (
    slotB.start - slotA.end >= minBreak || slotA.start - slotB.end >= minBreak
  );
}

function needsMoreRestByLabel(
  labelA,
  labelB,
  minBreak = MIN_SAME_DAY_BREAK_MINUTES,
) {
  const rangeA = SESSION_RANGES[labelA];
  const rangeB = SESSION_RANGES[labelB];
  if (!rangeA || !rangeB) return false;
  if (isTimeOverlapping(rangeA, rangeB)) return true;
  return !hasSufficientBreak(rangeA, rangeB, minBreak);
}

function isGeneralCourse(course) {
  if (course.isgeneral === true || course.is_general === true) return true;
  const code = (course.course_code || "").trim().toUpperCase();
  return GENERAL_PREFIXES.some((prefix) => code.startsWith(prefix));
}

function getCohortKey(course) {
  return `${Number(course.department_id)}_${Number(course.course_level)}`;
}

// Minimum 2 invigilators per hall; 1 extra per 50 students above 100
function getRequiredInvigilators(allocatedStudents) {
  return Math.max(2, Math.ceil(Number(allocatedStudents) / 50));
}

function toDateKey(examDate) {
  if (!examDate) return "";
  if (examDate instanceof Date) {
    if (Number.isNaN(examDate.getTime())) return "";
    const y = examDate.getFullYear();
    const m = String(examDate.getMonth() + 1).padStart(2, "0");
    const d = String(examDate.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  const match = String(examDate).match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : String(examDate).trim();
}

function getDayName(examDate) {
  const key = toDateKey(examDate);
  const match = key.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return "Monday";
  const [, y, m, d] = match.map(Number);
  const dayIndex = new Date(y, m - 1, d).getDay();
  return Number.isNaN(dayIndex) ? "Monday" : daysOfWeek[dayIndex];
}

function getHallSlotKey(hallId, dateKey, sessionLabel) {
  return `${Number(hallId)}|${dateKey}|${sessionLabel}`;
}

// Picks the tightest-fitting single hall, or splits across largest free halls
function selectHallsForEnrollment(candidateHalls, enrolled, isOverflow) {
  const safeEnrolled = Math.max(Number(enrolled) || 0, 0);
  const pool = Array.isArray(candidateHalls) ? [...candidateHalls] : [];
  if (pool.length === 0) return [];

  const sortedAsc = [...pool].sort(
    (a, b) => Number(a.exam_capacity) - Number(b.exam_capacity),
  );
  const bestSingleHall = sortedAsc.find(
    (h) => Number(h.exam_capacity) >= safeEnrolled,
  );

  if (bestSingleHall) {
    return [{ hall: bestSingleHall, seats: safeEnrolled }];
  }

  const sortedDesc = [...pool].sort(
    (a, b) => Number(b.exam_capacity) - Number(a.exam_capacity),
  );

  let remaining = safeEnrolled;
  const allocations = [];

  for (let i = 0; i < sortedDesc.length; i++) {
    const hall = sortedDesc[i];
    if (remaining <= 0 && allocations.length > 0) break;

    const capacity = Number(hall.exam_capacity) || 0;
    const isLast = i === sortedDesc.length - 1;
    const seats =
      isLast && isOverflow
        ? Math.max(remaining, 0)
        : Math.min(remaining, capacity);

    allocations.push({ hall, seats });
    remaining -= seats;
  }

  return allocations;
}

function GenerateTimetable({ courses, halls, examDates, lecturers = [] }) {
  const ExamTimeTable = [];
  const Invigilations = [];
  const warnings = [];
  const scheduledCourseIds = new Set();

  // Deduplicate halls by id so split/overflow logic never double-selects a hall
  const uniqueHalls = Array.from(
    new Map((halls || []).map((h) => [Number(h.id), h])).values(),
  );

  const cohortSchedule = new Map();
  const generalLevelDays = new Map();
  const dayStartAnchor = new Map(); // dateKey -> first committed session.start
  const hallBookings = new Map();
  const lecturerBookings = new Map();
  const usedHallSlots = new Set();
  const lecturerDutyCount = new Map(lecturers.map((l) => [Number(l.id), 0]));

  function isSessionAllowedOnDay(dateKey, session, strictAnchor = true) {
    const anchorStart = dayStartAnchor.get(dateKey);
    if (anchorStart === undefined) return true;
    if (session.start === anchorStart) return true;
    // Allow afternoon slot (02:30 PM) to pair with morning anchors, never mix 08:30 & 09:30 starts
    if (strictAnchor) {
      return anchorStart <= 570 && session.start >= 870;
    }
    return Math.abs(session.start - anchorStart) !== 60;
  }

  function rebuildDayAnchors() {
    dayStartAnchor.clear();
    for (const row of ExamTimeTable) {
      const dateKey = toDateKey(row.exam_date);
      const range = SESSION_RANGES[row.session_time];
      if (!dateKey || !range) continue;
      const existing = dayStartAnchor.get(dateKey);
      if (existing === undefined || range.start < existing) {
        dayStartAnchor.set(dateKey, range.start);
      }
    }
  }

  function isHallFree(examDate, hallId, candidateSlot, sessionLabel = null) {
    const dateKey = toDateKey(examDate);
    if (sessionLabel && usedHallSlots.has(getHallSlotKey(hallId, dateKey, sessionLabel))) {
      return false;
    }
    const key = `${dateKey}_${Number(hallId)}`;
    const bookings = hallBookings.get(key) || [];
    return !bookings.some((booked) => isTimeOverlapping(booked, candidateSlot));
  }

  function bookHallSlot(examDate, hallId, slot, sessionLabel = null) {
    const dateKey = toDateKey(examDate);
    const key = `${dateKey}_${Number(hallId)}`;
    if (!hallBookings.has(key)) hallBookings.set(key, []);
    hallBookings.get(key).push({ start: slot.start, end: slot.end });
    if (sessionLabel) {
      usedHallSlots.add(getHallSlotKey(hallId, dateKey, sessionLabel));
    }
  }

  function rebuildHallBookingsFromTable() {
    hallBookings.clear();
    usedHallSlots.clear();
    for (const row of ExamTimeTable) {
      const range = SESSION_RANGES[row.session_time];
      if (!range) continue;
      bookHallSlot(row.exam_date, row.hall_id, range, row.session_time);
    }
  }

  function releaseHallBookingsForCourse(courseId) {
    const targetId = Number(courseId);
    const remainingRows = ExamTimeTable.filter(
      (r) => Number(r.course_id) !== targetId,
    );

    hallBookings.clear();
    usedHallSlots.clear();
    for (const row of remainingRows) {
      const range = SESSION_RANGES[row.session_time];
      if (!range) continue;
      bookHallSlot(row.exam_date, row.hall_id, range, row.session_time);
    }
  }

  function isLecturerFree(examDate, lecturerId, candidateSlot) {
    const dateKey = toDateKey(examDate);
    const key = `${dateKey}_${Number(lecturerId)}`;
    const bookings = lecturerBookings.get(key) || [];
    return !bookings.some((booked) => isTimeOverlapping(booked, candidateSlot));
  }

  function bookLecturerSlot(examDate, lecturerId, slot) {
    const dateKey = toDateKey(examDate);
    const lecId = Number(lecturerId);
    const key = `${dateKey}_${lecId}`;
    if (!lecturerBookings.has(key)) lecturerBookings.set(key, []);
    lecturerBookings.get(key).push({ start: slot.start, end: slot.end });
    lecturerDutyCount.set(lecId, (lecturerDutyCount.get(lecId) || 0) + 1);
  }

  function rebuildLecturerBookings() {
    lecturerBookings.clear();
    for (const id of lecturerDutyCount.keys()) {
      lecturerDutyCount.set(id, 0);
    }
    for (const inv of Invigilations) {
      const range = SESSION_RANGES[inv.session_time];
      if (!range) continue;
      bookLecturerSlot(inv.exam_date, inv.lecturer_id, range);
    }
  }

  function assignInvigilatorsForCourse(
    course,
    allocatedHalls,
    examDate,
    session,
  ) {
    const courseLecturers = Array.isArray(course.course_lecturers)
      ? [...course.course_lecturers].sort(
          (a, b) => Number(Boolean(b.is_lead)) - Number(Boolean(a.is_lead)),
        )
      : [];

    const freeCourseLecturers = courseLecturers.filter((cl) =>
      isLecturerFree(examDate, cl.lecturer_id, session),
    );

    let courseLecIndex = 0;

    for (const hallEntry of allocatedHalls) {
      const needed = getRequiredInvigilators(hallEntry.allocated_students);
      let assignedToHall = 0;

      while (
        assignedToHall < needed &&
        courseLecIndex < freeCourseLecturers.length
      ) {
        const cl = freeCourseLecturers[courseLecIndex++];
        if (!isLecturerFree(examDate, cl.lecturer_id, session)) continue;

        bookLecturerSlot(examDate, cl.lecturer_id, session);
        Invigilations.push({
          course_id: course.id,
          lecturer_id: cl.lecturer_id,
          hall_id: hallEntry.hall_id,
          exam_date: toDateKey(examDate),
          session_time: session.label,
          is_lead: Boolean(cl.is_lead),
        });
        assignedToHall++;
      }

      if (assignedToHall < needed && lecturers.length > 0) {
        const candidatePool = lecturers
          .filter((l) => isLecturerFree(examDate, l.id, session))
          .sort((a, b) => {
            const dutyDiff =
              (lecturerDutyCount.get(Number(a.id)) || 0) -
              (lecturerDutyCount.get(Number(b.id)) || 0);
            if (dutyDiff !== 0) return dutyDiff;
            const deptA = Number(a.department_id === course.department_id);
            const deptB = Number(b.department_id === course.department_id);
            return deptB - deptA;
          });

        for (const lec of candidatePool) {
          if (assignedToHall >= needed) break;
          bookLecturerSlot(examDate, lec.id, session);
          Invigilations.push({
            course_id: course.id,
            lecturer_id: lec.id,
            hall_id: hallEntry.hall_id,
            exam_date: toDateKey(examDate),
            session_time: session.label,
            is_lead: assignedToHall === 0,
          });
          assignedToHall++;
        }
      }
    }
  }

  const sortedCourses = [...courses].sort((a, b) => {
    const genDiff = Number(isGeneralCourse(b)) - Number(isGeneralCourse(a));
    if (genDiff !== 0) return genDiff;
    if (Number(b.course_unit) !== Number(a.course_unit)) {
      return Number(b.course_unit) - Number(a.course_unit);
    }
    return Number(b.total_enrolled) - Number(a.total_enrolled);
  });

  function isSlotValidForCourse(course, dayNumber, session, policy) {
    const {
      minGap,
      maxPerDay,
      enforceHighUnitSingle = true,
      enforceBreak = true,
      allowGeneralSameDay = false,
    } = policy;

    const level = Number(course.course_level);
    const genDaysForLevel = generalLevelDays.get(level) || new Set();

    if (!allowGeneralSameDay && genDaysForLevel.has(dayNumber)) return false;

    if (minGap > 0) {
      for (const genDay of genDaysForLevel) {
        if (Math.abs(dayNumber - genDay) < minGap) return false;
      }
    }

    if (isGeneralCourse(course)) {
      if (minGap > 0) {
        for (const [key, dayMap] of cohortSchedule.entries()) {
          if (key.endsWith(`_${level}`)) {
            for (const d of dayMap.keys()) {
              if (Math.abs(dayNumber - d) < minGap) return false;
            }
          }
        }
      }
      return true;
    }

    const cohortKey = getCohortKey(course);
    const dayMap = cohortSchedule.get(cohortKey) || new Map();

    if (minGap > 0) {
      for (const d of dayMap.keys()) {
        if (d !== dayNumber && Math.abs(dayNumber - d) < minGap) {
          return false;
        }
      }
    }

    const todaySlots = dayMap.get(dayNumber) || [];
    if (todaySlots.length >= maxPerDay) return false;

    const hasTimeOverlap = todaySlots.some((existingSlot) =>
      isTimeOverlapping(existingSlot, session),
    );
    if (hasTimeOverlap) return false;

    if (
      enforceHighUnitSingle &&
      maxPerDay === 1 &&
      todaySlots.length > 0 &&
      Number(course.course_unit) >= 3
    ) {
      return false;
    }

    if (enforceBreak) {
      const hasConflict = todaySlots.some(
        (existingSlot) => !hasSufficientBreak(existingSlot, session),
      );
      if (hasConflict) return false;
    }

    return true;
  }

  function commitPlacement(
    course,
    examDate,
    dayNumber,
    session,
    chosenHalls,
    isOverflow,
  ) {
    const dateKey = toDateKey(examDate);
    const dayName = getDayName(dateKey);
    const allocatedHalls = [];
    const enrolled = Number(course.total_enrolled) || 0;

    const allocations = selectHallsForEnrollment(
      chosenHalls,
      enrolled,
      isOverflow,
    );

    for (const { hall, seats } of allocations) {
      const slotKey = getHallSlotKey(hall.id, dateKey, session.label);
      if (usedHallSlots.has(slotKey)) continue;

      bookHallSlot(dateKey, hall.id, session, session.label);
      const entry = {
        course_id: course.id,
        hall_id: hall.id,
        day_number: dayNumber,
        days_of_week: dayName,
        exam_date: dateKey,
        session_time: session.label,
        allocated_students: seats,
      };
      ExamTimeTable.push(entry);
      allocatedHalls.push(entry);
    }

    if (allocatedHalls.length === 0) {
      return false;
    }

    const currentAnchor = dayStartAnchor.get(dateKey);
    if (currentAnchor === undefined || session.start < currentAnchor) {
      dayStartAnchor.set(dateKey, session.start);
    }

    assignInvigilatorsForCourse(course, allocatedHalls, dateKey, session);

    const level = Number(course.course_level);
    if (isGeneralCourse(course)) {
      if (!generalLevelDays.has(level)) generalLevelDays.set(level, new Set());
      generalLevelDays.get(level).add(dayNumber);
    }

    const cohortKey = getCohortKey(course);
    if (!cohortSchedule.has(cohortKey)) cohortSchedule.set(cohortKey, new Map());
    const dayMap = cohortSchedule.get(cohortKey);
    if (!dayMap.has(dayNumber)) dayMap.set(dayNumber, []);
    dayMap.get(dayNumber).push({ start: session.start, end: session.end });

    scheduledCourseIds.add(course.id);
    return true;
  }

  function tryScheduleCourse(course, policy, passName) {
    const enrolled = Number(course.total_enrolled) || 0;
    const strictAnchor = passName !== "force-fit-overflow";

    for (let i = 0; i < examDates.length; i++) {
      const dateKey = toDateKey(examDates[i]);
      const dayNumber = i + 1;
      const startOffset =
        (dayNumber + Number(course.id || 0)) % SESSIONS.length;
      const orderedSessions = [
        ...SESSIONS.slice(startOffset),
        ...SESSIONS.slice(0, startOffset),
      ];

      for (const session of orderedSessions) {
        if (!isSessionAllowedOnDay(dateKey, session, strictAnchor)) continue;
        if (!isSlotValidForCourse(course, dayNumber, session, policy)) continue;

        const freeHalls = uniqueHalls.filter((h) =>
          isHallFree(dateKey, h.id, session, session.label),
        );
        if (freeHalls.length === 0) continue;

        const totalCapacity = freeHalls.reduce(
          (sum, h) => sum + Number(h.exam_capacity),
          0,
        );

        if (totalCapacity < enrolled && !policy.allowCapacityOverflow) continue;

        const isOverflow = totalCapacity < enrolled;
        const committed = commitPlacement(
          course,
          dateKey,
          dayNumber,
          session,
          freeHalls,
          isOverflow,
        );
        if (!committed) continue;

        if (passName !== "strict" || isOverflow) {
          warnings.push({
            course_id: course.id,
            course_code: course.course_code,
            exam_date: dateKey,
            session_time: session.label,
            pass: passName,
            capacity_overflow: isOverflow,
          });
        }
        return true;
      }
    }
    return false;
  }

  const passes = [
    { name: "strict", minGap: 3, maxPerDay: 1, onlyHighUnit: true },
    { name: "relaxed-gap-2", minGap: 2, maxPerDay: 1, onlyHighUnit: false },
    { name: "relaxed-gap-1", minGap: 1, maxPerDay: 1, onlyHighUnit: false },
    { name: "two-per-day", minGap: 1, maxPerDay: 2, onlyHighUnit: false },
    {
      name: "same-day-no-gap",
      minGap: 0,
      maxPerDay: 3,
      enforceHighUnitSingle: false,
      enforceBreak: false,
      allowGeneralSameDay: true,
      onlyHighUnit: false,
    },
    {
      name: "force-fit-overflow",
      minGap: 0,
      maxPerDay: Number.MAX_SAFE_INTEGER,
      enforceHighUnitSingle: false,
      enforceBreak: false,
      allowGeneralSameDay: true,
      allowCapacityOverflow: true,
      onlyHighUnit: false,
    },
  ];

  for (const pass of passes) {
    for (const course of sortedCourses) {
      if (scheduledCourseIds.has(course.id)) continue;
      if (pass.onlyHighUnit && Number(course.course_unit) < 3) continue;
      tryScheduleCourse(course, pass, pass.name);
    }
  }

  // Post-pass repair: eliminate overlapping exams AND enforce 120-min cohort rest buffer
  const courseById = new Map(courses.map((c) => [Number(c.id), c]));
  const rowsByCourse = new Map();
  for (const row of ExamTimeTable) {
    const id = Number(row.course_id);
    if (!rowsByCourse.has(id)) rowsByCourse.set(id, []);
    rowsByCourse.get(id).push(row);
  }

  let invigilationsDirty = false;

  function relocateCourse(
    courseId,
    course,
    candidateDate,
    candidateDay,
    session,
    freeHalls,
    passName,
  ) {
    releaseHallBookingsForCourse(courseId);

    const enrolled = Number(course.total_enrolled || 0);
    const allocations = selectHallsForEnrollment(freeHalls, enrolled, false);
    const replacementRows = [];
    const newDayName = getDayName(candidateDate);

    for (const { hall, seats } of allocations) {
      const slotKey = getHallSlotKey(hall.id, candidateDate, session.label);
      if (usedHallSlots.has(slotKey)) continue;

      bookHallSlot(candidateDate, hall.id, session, session.label);
      replacementRows.push({
        course_id: course.id,
        hall_id: hall.id,
        day_number: candidateDay,
        days_of_week: newDayName,
        exam_date: candidateDate,
        session_time: session.label,
        allocated_students: seats,
      });
    }

    if (replacementRows.length === 0) {
      rebuildHallBookingsFromTable();
      return false;
    }

    for (let idx = ExamTimeTable.length - 1; idx >= 0; idx--) {
      if (Number(ExamTimeTable[idx].course_id) === courseId) {
        ExamTimeTable.splice(idx, 1);
      }
    }
    ExamTimeTable.push(...replacementRows);
    rowsByCourse.set(courseId, replacementRows);
    rebuildDayAnchors();

    for (let idx = Invigilations.length - 1; idx >= 0; idx--) {
      if (Number(Invigilations[idx].course_id) === courseId) {
        Invigilations.splice(idx, 1);
      }
    }
    rebuildLecturerBookings();
    assignInvigilatorsForCourse(course, replacementRows, candidateDate, session);
    invigilationsDirty = true;

    warnings.push({
      course_id: course.id,
      course_code: course.course_code,
      exam_date: candidateDate,
      session_time: session.label,
      pass: passName,
      capacity_overflow: false,
    });
    return true;
  }

  for (const [courseId, rows] of rowsByCourse.entries()) {
    const course = courseById.get(courseId);
    if (!course) continue;
    const cohortKey = getCohortKey(course);
    const primary = rows[0];

    const needsRestRepair = ExamTimeTable.some((other) => {
      if (Number(other.course_id) === courseId) return false;
      if (toDateKey(other.exam_date) !== toDateKey(primary.exam_date)) {
        return false;
      }
      const otherCourse = courseById.get(Number(other.course_id));
      if (!otherCourse || getCohortKey(otherCourse) !== cohortKey) return false;
      return needsMoreRestByLabel(other.session_time, primary.session_time);
    });

    if (!needsRestRepair) continue;

    let moved = false;
    const enrolled = Number(course.total_enrolled || 0);

    // Pass A: 120-min rest buffer + same-day start anchor
    for (let i = 0; i < examDates.length && !moved; i++) {
      const candidateDate = toDateKey(examDates[i]);
      const candidateDay = i + 1;

      for (const session of SESSIONS) {
        if (!isSessionAllowedOnDay(candidateDate, session, true)) continue;

        const cohortRestConflict = ExamTimeTable.some((other) => {
          if (Number(other.course_id) === courseId) return false;
          if (toDateKey(other.exam_date) !== candidateDate) return false;
          const otherCourse = courseById.get(Number(other.course_id));
          if (!otherCourse || getCohortKey(otherCourse) !== cohortKey) {
            return false;
          }
          return needsMoreRestByLabel(other.session_time, session.label);
        });
        if (cohortRestConflict) continue;

        const freeHalls = uniqueHalls.filter((h) =>
          isHallFree(candidateDate, h.id, session, session.label),
        );
        const totalCap = freeHalls.reduce(
          (sum, h) => sum + Number(h.exam_capacity),
          0,
        );
        if (totalCap < enrolled) continue;

        moved = relocateCourse(
          courseId,
          course,
          candidateDate,
          candidateDay,
          session,
          freeHalls,
          "cohort-rest-repair",
        );
        if (moved) break;
      }
    }

    // Pass B: fallback zero-overlap slot if 120-min rest isn't available
    if (!moved) {
      for (let i = 0; i < examDates.length && !moved; i++) {
        const candidateDate = toDateKey(examDates[i]);
        const candidateDay = i + 1;

        for (const session of SESSIONS) {
          const cohortOverlap = ExamTimeTable.some((other) => {
            if (Number(other.course_id) === courseId) return false;
            if (toDateKey(other.exam_date) !== candidateDate) return false;
            const otherCourse = courseById.get(Number(other.course_id));
            if (!otherCourse || getCohortKey(otherCourse) !== cohortKey) {
              return false;
            }
            const rangeA = SESSION_RANGES[other.session_time];
            const rangeB = SESSION_RANGES[session.label];
            return rangeA && rangeB && isTimeOverlapping(rangeA, rangeB);
          });
          if (cohortOverlap) continue;

          const freeHalls = uniqueHalls.filter((h) =>
            isHallFree(candidateDate, h.id, session, session.label),
          );
          const totalCap = freeHalls.reduce(
            (sum, h) => sum + Number(h.exam_capacity),
            0,
          );
          if (totalCap < enrolled) continue;

          moved = relocateCourse(
            courseId,
            course,
            candidateDate,
            candidateDay,
            session,
            freeHalls,
            "cohort-clash-repair",
          );
          if (moved) break;
        }
      }
    }
  }

  // Final uniqueness sweep on ExamTimeTable by (hall_id, exam_date, session_time)
  const finalSeenSlots = new Set();
  const deduplicatedTimetable = [];
  for (const row of ExamTimeTable) {
    const slotKey = getHallSlotKey(
      row.hall_id,
      toDateKey(row.exam_date),
      row.session_time,
    );
    if (finalSeenSlots.has(slotKey)) continue;
    finalSeenSlots.add(slotKey);
    deduplicatedTimetable.push(row);
  }

  if (invigilationsDirty) {
    rebuildLecturerBookings();
  }

  const unscheduledCourses = sortedCourses.filter(
    (c) => !scheduledCourseIds.has(c.id),
  );

  return {
    ExamTimeTable: deduplicatedTimetable,
    unscheduledCourses,
    Invigilations,
    warnings,
  };
}

module.exports = GenerateTimetable;
