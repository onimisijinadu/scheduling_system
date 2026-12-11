const SESSIONS = [
  { label: "08:30 AM - 11:30 AM", start: 510, end: 690 },
  { label: "09:30 AM - 12:30 PM", start: 570, end: 750 },
  { label: "10:30 AM - 01:30 PM", start: 630, end: 810 },
  { label: "11:30 AM - 02:30 PM", start: 690, end: 870 },
  { label: "02:30 PM - 05:30 PM", start: 870, end: 1050 },
];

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

function isGeneralCourse(course) {
  if (course.isgeneral === true || course.is_general === true) return true;
  const code = (course.course_code || "").trim().toUpperCase();
  return GENERAL_PREFIXES.some((prefix) => code.startsWith(prefix));
}

function getCohortKey(course) {
  return `${course.department_id}_${Number(course.course_level)}`;
}

// Minimum 2 invigilators per hall; 1 extra per 50 students above 100
function getRequiredInvigilators(allocatedStudents) {
  return Math.max(2, Math.ceil(Number(allocatedStudents) / 50));
}

function GenerateTimetable({ courses, halls, examDates, lecturers = [] }) {
  const ExamTimeTable = [];
  const Invigilations = [];
  const scheduledCourseIds = new Set();

  // Map<cohortKey, Map<dayNumber, Array<{ start, end }>>>
  const cohortSchedule = new Map();
  // Map<level, Set<dayNumber>>
  const generalLevelDays = new Map();
  // Map<"YYYY-MM-DD_hallId", Array<{ start, end }>>
  const hallBookings = new Map();
  // Map<"YYYY-MM-DD_lecturerId", Array<{ start, end }>>
  const lecturerBookings = new Map();
  // Map<lecturerId, number> — tracks total duties per lecturer for fair distribution
  const lecturerDutyCount = new Map(lecturers.map((l) => [l.id, 0]));

  function isHallFree(examDate, hallId, candidateSlot) {
    const key = `${examDate}_${hallId}`;
    const bookings = hallBookings.get(key) || [];
    return !bookings.some((booked) => isTimeOverlapping(booked, candidateSlot));
  }

  function bookHallSlot(examDate, hallId, slot) {
    const key = `${examDate}_${hallId}`;
    if (!hallBookings.has(key)) hallBookings.set(key, []);
    hallBookings.get(key).push({ start: slot.start, end: slot.end });
  }

  function isLecturerFree(examDate, lecturerId, candidateSlot) {
    const key = `${examDate}_${lecturerId}`;
    const bookings = lecturerBookings.get(key) || [];
    return !bookings.some((booked) => isTimeOverlapping(booked, candidateSlot));
  }

  function bookLecturerSlot(examDate, lecturerId, slot) {
    const key = `${examDate}_${lecturerId}`;
    if (!lecturerBookings.has(key)) lecturerBookings.set(key, []);
    lecturerBookings.get(key).push({ start: slot.start, end: slot.end });
    lecturerDutyCount.set(
      lecturerId,
      (lecturerDutyCount.get(lecturerId) || 0) + 1,
    );
  }

  // Assigns invigilators across all halls used for a scheduled course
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

    // Filter course lecturers who are free during this session
    const freeCourseLecturers = courseLecturers.filter((cl) =>
      isLecturerFree(examDate, cl.lecturer_id, session),
    );

    let courseLecIndex = 0;

    for (const hallEntry of allocatedHalls) {
      const needed = getRequiredInvigilators(hallEntry.allocated_students);
      let assignedToHall = 0;

      // 1. First assign the course's own lecturer(s) (lead lecturer goes to first/main hall)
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
          exam_date: examDate,
          session_time: session.label,
          is_lead: Boolean(cl.is_lead),
        });
        assignedToHall++;
      }

      // 2. Fill remaining slots from general pool sorted by lowest duty count (fairness soft constraint)
      if (assignedToHall < needed && lecturers.length > 0) {
        const candidatePool = lecturers
          .filter((l) => isLecturerFree(examDate, l.id, session))
          .sort((a, b) => {
            const dutyDiff =
              (lecturerDutyCount.get(a.id) || 0) -
              (lecturerDutyCount.get(b.id) || 0);
            if (dutyDiff !== 0) return dutyDiff;
            // Tie-breaker: prefer lecturers from the same department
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
            exam_date: examDate,
            session_time: session.label,
            // If no course lecturer was available for this hall, make the first assigned lecturer lead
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

  function isSlotValidForCourse(course, dayNumber, session, minGap, maxPerDay) {
    const level = Number(course.course_level);
    const genDaysForLevel = generalLevelDays.get(level) || new Set();

    if (genDaysForLevel.has(dayNumber)) return false;

    for (const genDay of genDaysForLevel) {
      if (Math.abs(dayNumber - genDay) < minGap) return false;
    }

    if (isGeneralCourse(course)) {
      for (const [key, dayMap] of cohortSchedule.entries()) {
        if (key.endsWith(`_${level}`)) {
          for (const d of dayMap.keys()) {
            if (Math.abs(dayNumber - d) < minGap) return false;
          }
        }
      }
      return true;
    }

    const cohortKey = getCohortKey(course);
    const dayMap = cohortSchedule.get(cohortKey) || new Map();

    for (const d of dayMap.keys()) {
      if (d !== dayNumber && Math.abs(dayNumber - d) < minGap) {
        return false;
      }
    }

    const todaySlots = dayMap.get(dayNumber) || [];
    if (todaySlots.length >= maxPerDay) return false;

    if (
      maxPerDay === 1 &&
      todaySlots.length > 0 &&
      Number(course.course_unit) >= 3
    ) {
      return false;
    }

    const hasConflict = todaySlots.some(
      (existingSlot) => !hasSufficientBreak(existingSlot, session),
    );
    if (hasConflict) return false;

    return true;
  }

  function tryScheduleCourse(course, minGap, maxPerDay) {
    for (let i = 0; i < examDates.length; i++) {
      const examDate = examDates[i];
      const dayNumber = i + 1;

      const startOffset =
        (dayNumber + Number(course.id || 0)) % SESSIONS.length;
      const orderedSessions = [
        ...SESSIONS.slice(startOffset),
        ...SESSIONS.slice(0, startOffset),
      ];

      for (const session of orderedSessions) {
        if (
          !isSlotValidForCourse(course, dayNumber, session, minGap, maxPerDay)
        ) {
          continue;
        }

        const freeHalls = halls.filter((h) =>
          isHallFree(examDate, h.id, session),
        );

        const totalCapacity = freeHalls.reduce(
          (sum, h) => sum + Number(h.exam_capacity),
          0,
        );

        if (totalCapacity < Number(course.total_enrolled)) {
          continue;
        }

        const dayName = daysOfWeek[new Date(examDate).getUTCDay()];
        const allocatedHalls = [];

        const bestSingleHall = [...freeHalls]
          .reverse()
          .find(
            (h) => Number(h.exam_capacity) >= Number(course.total_enrolled),
          );

        if (bestSingleHall) {
          bookHallSlot(examDate, bestSingleHall.id, session);
          const entry = {
            course_id: course.id,
            hall_id: bestSingleHall.id,
            day_number: dayNumber,
            days_of_week: dayName,
            exam_date: examDate,
            session_time: session.label,
            allocated_students: Number(course.total_enrolled),
          };
          ExamTimeTable.push(entry);
          allocatedHalls.push(entry);
        } else {
          let remainingStudents = Number(course.total_enrolled);
          for (const hall of freeHalls) {
            if (remainingStudents <= 0) break;
            const seatsUsed = Math.min(
              remainingStudents,
              Number(hall.exam_capacity),
            );
            bookHallSlot(examDate, hall.id, session);
            const entry = {
              course_id: course.id,
              hall_id: hall.id,
              day_number: dayNumber,
              days_of_week: dayName,
              exam_date: examDate,
              session_time: session.label,
              allocated_students: seatsUsed,
            };
            ExamTimeTable.push(entry);
            allocatedHalls.push(entry);
            remainingStudents -= seatsUsed;
          }
        }

        // Assign invigilators to the newly booked hall(s)
        assignInvigilatorsForCourse(course, allocatedHalls, examDate, session);

        const level = Number(course.course_level);
        const slotEntry = { start: session.start, end: session.end };

        if (isGeneralCourse(course)) {
          if (!generalLevelDays.has(level)) {
            generalLevelDays.set(level, new Set());
          }
          generalLevelDays.get(level).add(dayNumber);
        }

        const cohortKey = getCohortKey(course);
        if (!cohortSchedule.has(cohortKey)) {
          cohortSchedule.set(cohortKey, new Map());
        }
        const dayMap = cohortSchedule.get(cohortKey);
        if (!dayMap.has(dayNumber)) dayMap.set(dayNumber, []);
        dayMap.get(dayNumber).push(slotEntry);

        scheduledCourseIds.add(course.id);
        return true;
      }
    }
    return false;
  }

  const passes = [
    { minGap: 3, maxPerDay: 1, onlyHighUnit: true },
    { minGap: 2, maxPerDay: 1, onlyHighUnit: false },
    { minGap: 1, maxPerDay: 1, onlyHighUnit: false },
    { minGap: 1, maxPerDay: 2, onlyHighUnit: false },
  ];

  for (const pass of passes) {
    for (const course of sortedCourses) {
      if (scheduledCourseIds.has(course.id)) continue;
      if (pass.onlyHighUnit && Number(course.course_unit) < 3) continue;

      tryScheduleCourse(course, pass.minGap, pass.maxPerDay);
    }
  }

  const unscheduledCourses = sortedCourses.filter(
    (c) => !scheduledCourseIds.has(c.id),
  );

  return { ExamTimeTable, unscheduledCourses, Invigilations };
}

module.exports = GenerateTimetable;

// const SESSIONS = [
//   { label: "08:30 AM - 11:30 AM", start: 510, end: 690 },
//   { label: "09:30 AM - 12:30 PM", start: 570, end: 750 },
//   { label: "10:30 AM - 01:30 PM", start: 630, end: 810 },
//   { label: "11:30 AM - 02:30 PM", start: 690, end: 870 },
//   { label: "02:30 PM - 05:30 PM", start: 870, end: 1050 },
// ];

// const daysOfWeek = [
//   "Sunday",
//   "Monday",
//   "Tuesday",
//   "Wednesday",
//   "Thursday",
//   "Friday",
//   "Saturday",
// ];

// // const GENERAL_PREFIXES = ["GST", "GNS", "ENT"];
// const MIN_SAME_DAY_BREAK_MINUTES = 120;

// function isTimeOverlapping(slotA, slotB) {
//   return slotA.start < slotB.end && slotB.start < slotA.end;
// }

// function hasSufficientBreak(
//   slotA,
//   slotB,
//   minBreak = MIN_SAME_DAY_BREAK_MINUTES,
// ) {
//   return (
//     slotB.start - slotA.end >= minBreak || slotA.start - slotB.end >= minBreak
//   );
// }

// // Handles boolean DB flag (isgeneral / is_general) AND university-wide prefixes
// function isGeneralCourse(course) {
//   if (course.isgeneral === true) return true;
//   return false;
// }

// // Scope getCohortKey by department_id and course_level (since general/shared courses already lock the entire level via generalLevelDays)
// function getCohortKey(course) {
//   return `${course.department_id}_${Number(course.course_level)}`;
// }

// function GenerateTimetable({ courses, halls, examDates }) {
//   const ExamTimeTable = [];
//   const scheduledCourseIds = new Set();

//   // Map<cohortKey, Map<dayNumber, Array<{ start, end }>>>
//   const cohortSchedule = new Map();
//   // Map<level, Set<dayNumber>> — tracks every dayNumber that has a General Course for `level`
//   const generalLevelDays = new Map();
//   // Map<"YYYY-MM-DD_hallId", Array<{ start, end }>>
//   const hallBookings = new Map();

//   function isHallFree(examDate, hallId, candidateSlot) {
//     const key = `${examDate}_${hallId}`;
//     const bookings = hallBookings.get(key) || [];
//     return !bookings.some((booked) => isTimeOverlapping(booked, candidateSlot));
//   }

//   function bookHallSlot(examDate, hallId, slot) {
//     const key = `${examDate}_${hallId}`;
//     if (!hallBookings.has(key)) hallBookings.set(key, []);
//     hallBookings.get(key).push({ start: slot.start, end: slot.end });
//   }

//   const sortedCourses = [...courses].sort((a, b) => {
//     const genDiff = Number(isGeneralCourse(b)) - Number(isGeneralCourse(a));
//     if (genDiff !== 0) return genDiff;
//     if (Number(b.course_unit) !== Number(a.course_unit)) {
//       return Number(b.course_unit) - Number(a.course_unit);
//     }
//     return Number(b.total_enrolled) - Number(a.total_enrolled);
//   });

//   function isSlotValidForCourse(course, dayNumber, session, minGap, maxPerDay) {
//     const level = Number(course.course_level);
//     const genDaysForLevel = generalLevelDays.get(level) || new Set();

//     // 1. General course days are strictly exclusive for that level (no 2nd exam morning/afternoon)
//     if (genDaysForLevel.has(dayNumber)) return false;

//     // 2. Enforce study gap away from any General Course day at this level
//     for (const genDay of genDaysForLevel) {
//       if (Math.abs(dayNumber - genDay) < minGap) return false;
//     }

//     if (isGeneralCourse(course)) {
//       // Check ALL cohorts at this level so a general course doesn't violate any cohort's study gap
//       for (const [key, dayMap] of cohortSchedule.entries()) {
//         if (key.endsWith(`_${level}`)) {
//           for (const d of dayMap.keys()) {
//             if (Math.abs(dayNumber - d) < minGap) return false;
//           }
//         }
//       }
//       return true;
//     }

//     const cohortKey = getCohortKey(course);
//     const dayMap = cohortSchedule.get(cohortKey) || new Map();

//     // 3. Enforce study gap between different exam days for this cohort
//     for (const d of dayMap.keys()) {
//       if (d !== dayNumber && Math.abs(dayNumber - d) < minGap) {
//         return false;
//       }
//     }

//     // 4. Same-day exam limit & mandatory 2-hour rest buffer
//     const todaySlots = dayMap.get(dayNumber) || [];
//     if (todaySlots.length >= maxPerDay) return false;

//     // Only block 3-unit same-day pairing during Passes 1–3 (maxPerDay === 1)
//     if (
//       maxPerDay === 1 &&
//       todaySlots.length > 0 &&
//       Number(course.course_unit) >= 3
//     ) {
//       return false;
//     }

//     const hasConflict = todaySlots.some(
//       (existingSlot) => !hasSufficientBreak(existingSlot, session),
//     );
//     if (hasConflict) return false;

//     return true;
//   }

//   function tryScheduleCourse(course, minGap, maxPerDay) {
//     for (let i = 0; i < examDates.length; i++) {
//       const examDate = examDates[i];
//       const dayNumber = i + 1;

//       const startOffset =
//         (dayNumber + Number(course.id || 0)) % SESSIONS.length;
//       const orderedSessions = [
//         ...SESSIONS.slice(startOffset),
//         ...SESSIONS.slice(0, startOffset),
//       ];

//       for (const session of orderedSessions) {
//         if (
//           !isSlotValidForCourse(course, dayNumber, session, minGap, maxPerDay)
//         ) {
//           continue;
//         }

//         const freeHalls = halls.filter((h) =>
//           isHallFree(examDate, h.id, session),
//         );

//         const totalCapacity = freeHalls.reduce(
//           (sum, h) => sum + Number(h.exam_capacity),
//           0,
//         );

//         if (totalCapacity < Number(course.total_enrolled)) {
//           continue;
//         }

//         const dayName = daysOfWeek[new Date(examDate).getDay()];
//         const bestSingleHall = [...freeHalls]
//           .reverse()
//           .find(
//             (h) => Number(h.exam_capacity) >= Number(course.total_enrolled),
//           );

//         if (bestSingleHall) {
//           bookHallSlot(examDate, bestSingleHall.id, session);
//           ExamTimeTable.push({
//             course_id: course.id,
//             hall_id: bestSingleHall.id,
//             day_number: dayNumber,
//             days_of_week: dayName,
//             exam_date: examDate,
//             session_time: session.label,
//             allocated_students: Number(course.total_enrolled),
//           });
//         } else {
//           let remainingStudents = Number(course.total_enrolled);
//           for (const hall of freeHalls) {
//             if (remainingStudents <= 0) break;
//             const seatsUsed = Math.min(
//               remainingStudents,
//               Number(hall.exam_capacity),
//             );
//             bookHallSlot(examDate, hall.id, session);
//             ExamTimeTable.push({
//               course_id: course.id,
//               hall_id: hall.id,
//               day_number: dayNumber,
//               days_of_week: dayName,
//               exam_date: examDate,
//               session_time: session.label,
//               allocated_students: seatsUsed,
//             });
//             remainingStudents -= seatsUsed;
//           }
//         }

//         const level = Number(course.course_level);
//         const slotEntry = { start: session.start, end: session.end };

//         if (isGeneralCourse(course)) {
//           if (!generalLevelDays.has(level))
//             generalLevelDays.set(level, new Set());
//           generalLevelDays.get(level).add(dayNumber);
//         }

//         const cohortKey = getCohortKey(course);
//         if (!cohortSchedule.has(cohortKey)) {
//           cohortSchedule.set(cohortKey, new Map());
//         }
//         const dayMap = cohortSchedule.get(cohortKey);
//         if (!dayMap.has(dayNumber)) dayMap.set(dayNumber, []);
//         dayMap.get(dayNumber).push(slotEntry);

//         scheduledCourseIds.add(course.id);

//         const

//         entry.course_id,
//         entry.lecturer_id,
//         entry.hall_id,
//         entry.exam_date,
//         entry.session_time,
//         entry.is_lead,

//         return true;
//       }
//     }
//     return false;
//   }

//   // Run each relaxation pass ACROSS ALL COURSES before relaxing constraints
//   const passes = [
//     { minGap: 3, maxPerDay: 1, onlyHighUnit: true }, // Pass 1: 2-day study gap for 3+ unit courses
//     { minGap: 2, maxPerDay: 1, onlyHighUnit: false }, // Pass 2: 1-day study gap for all remaining courses
//     { minGap: 1, maxPerDay: 1, onlyHighUnit: false }, // Pass 3: Consecutive days allowed (1 exam/day)
//     { minGap: 1, maxPerDay: 2, onlyHighUnit: false }, // Pass 4: Up to 2 exams/day with >=2hr rest (non-general days)
//   ];

//   for (const pass of passes) {
//     for (const course of sortedCourses) {
//       if (scheduledCourseIds.has(course.id)) continue;
//       if (pass.onlyHighUnit && Number(course.course_unit) < 3) continue;

//       tryScheduleCourse(course, pass.minGap, pass.maxPerDay);
//     }
//   }

//   const unscheduledCourses = sortedCourses.filter(
//     (c) => !scheduledCourseIds.has(c.id),
//   );

//   return { ExamTimeTable, unscheduledCourses };
// }

// module.exports = GenerateTimetable;
