import '../../PrintTimetable.css';

import React, {
  useEffect,
  useMemo,
  useState,
} from 'react';

import { useLocation } from 'react-router';

import { useTimetable } from '../../context/useContext';

const formatDateParts = (rawDate, fallbackDay) => {
  if (!rawDate) {
    return { day: fallbackDay || "", formatted: "" };
  }
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) {
    return { day: fallbackDay || "", formatted: String(rawDate) };
  }
  return {
    day: fallbackDay || parsed.toLocaleDateString("en-GB", { weekday: "long" }),
    formatted: parsed.toLocaleDateString("en-GB"), // DD/MM/YYYY
  };
};

const inferSessionFromDate = (rawDate) => {
  const date = rawDate ? new Date(rawDate) : new Date();
  const safeDate = Number.isNaN(date.getTime()) ? new Date() : date;
  const year = safeDate.getFullYear();
  const month = safeDate.getMonth() + 1; // 1–12

  const startYear = month >= 8 ? year : year - 1;
  return `${startYear}/${startYear + 1}`;
};

const normalizeSemester = (rawSemester) => {
  const cleaned = String(rawSemester || "FIRST")
    .trim()
    .toUpperCase();
  if (cleaned === "2" || cleaned === "2ND" || cleaned.includes("SECOND")) {
    return "SECOND";
  }
  return "FIRST";
};

const parseVenues = (venues) => {
  if (Array.isArray(venues)) return venues;
  if (typeof venues === "string") {
    try {
      const parsed = JSON.parse(venues);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
};

const extractInvigilatorNames = (item) => {
  const raw =
    item.invigilators ??
    item.invigilator_names ??
    item.invigilator_name ??
    item.lecturer_name ??
    "";

  if (Array.isArray(raw)) {
    return raw
      .map((entry) => {
        if (typeof entry === "string") return entry.trim();
        if (entry && typeof entry === "object") {
          return (
            entry.name ||
            entry.full_name ||
            [entry.title, entry.first_name, entry.last_name]
              .filter(Boolean)
              .join(" ")
              .trim()
          );
        }
        return "";
      })
      .filter(Boolean);
  }

  if (typeof raw === "string" && raw.trim()) {
    return raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }

  return [];
};

const chunkArray = (arr, size) => {
  const safeSize = Math.max(1, Number(size) || 7);
  const pages = [];
  for (let i = 0; i < arr.length; i += safeSize) {
    pages.push(arr.slice(i, i + safeSize));
  }
  return pages;
};

export default function TimetableDoc({ rows, sessionLabel, semesterLabel }) {
  const location = useLocation();
  const { timeTable, timetableLoading, fetchError } = useTimetable();

  const sourceData = useMemo(() => {
    if (Array.isArray(rows)) return rows;
    if (Array.isArray(location.state?.rows)) return location.state.rows;
    return Array.isArray(timeTable) ? timeTable : [];
  }, [rows, location.state, timeTable]);

  const firstRow = sourceData[0] || {};

  const derivedSession = useMemo(() => {
    return (
      sessionLabel ||
      location.state?.session ||
      firstRow.session ||
      firstRow.academic_session ||
      inferSessionFromDate(firstRow.exam_date || firstRow.date)
    );
  }, [sessionLabel, location.state, firstRow]);

  const derivedSemester = useMemo(() => {
    return normalizeSemester(
      semesterLabel || location.state?.semester || firstRow.semester,
    );
  }, [semesterLabel, location.state, firstRow]);

  const [semester, setSemester] = useState(derivedSemester);
  const [datesPerPage, setDatesPerPage] = useState(7);

  useEffect(() => {
    setSemester(derivedSemester);
  }, [derivedSemester]);

  const groupedDates = useMemo(() => {
    if (sourceData.length === 0) return [];

    const sessionMap = new Map();

    for (const item of sourceData) {
      const dateKey = String(item.exam_date || item.date || "").slice(0, 10);
      const slotKey = String(
        item.session_time || item.time_slot || "Unscheduled",
      ).trim();
      const sessionId = `${dateKey}__${slotKey}`;

      const venueList = parseVenues(item.venues);
      const venueCodes = venueList.map((v) => v?.exam_venue).filter(Boolean);

      const allocatedSum = venueList.reduce(
        (sum, v) => sum + (Number(v?.allocated_students) || 0),
        0,
      );
      const courseEnrol =
        allocatedSum > 0 ? allocatedSum : Number(item.total_enrolled) || 0;

      const courseLine = `${item.course_code} [${courseEnrol}]${
        item.course_title ? ` — ${item.course_title}` : ""
      }`;

      const invigilatorNames = extractInvigilatorNames(item);

      if (!sessionMap.has(sessionId)) {
        sessionMap.set(sessionId, {
          dateKey,
          dayOfWeek: item.days_of_week || "",
          slot: slotKey,
          courses: [],
          totalEnrol: 0,
          venuesSet: new Set(),
          invigilatorsSet: new Set(),
        });
      }

      const sessionEntry = sessionMap.get(sessionId);
      sessionEntry.courses.push(courseLine);
      sessionEntry.totalEnrol += courseEnrol;
      venueCodes.forEach((code) => sessionEntry.venuesSet.add(code));
      invigilatorNames.forEach((name) =>
        sessionEntry.invigilatorsSet.add(name),
      );
    }

    const dateMap = new Map();

    for (const sessionEntry of sessionMap.values()) {
      if (!dateMap.has(sessionEntry.dateKey)) {
        dateMap.set(sessionEntry.dateKey, {
          dateKey: sessionEntry.dateKey,
          dayOfWeek: sessionEntry.dayOfWeek,
          slots: [],
        });
      }

      dateMap.get(sessionEntry.dateKey).slots.push({
        slot: sessionEntry.slot,
        courses: sessionEntry.courses,
        totalEnrol: sessionEntry.totalEnrol,
        venues: Array.from(sessionEntry.venuesSet).join(", "),
        invigilators: Array.from(sessionEntry.invigilatorsSet).join(", "),
      });
    }

    return Array.from(dateMap.values());
  }, [sourceData]);

  const pages = useMemo(
    () => chunkArray(groupedDates, datesPerPage),
    [groupedDates, datesPerPage],
  );

  if (timetableLoading) {
    return (
      <div className="timetable-wrapper">
        <p className="cell-center py-6">Loading timetable...</p>
      </div>
    );
  }

  if (fetchError) {
    return (
      <div className="timetable-wrapper">
        <p className="cell-center py-6 text-red-600">
          Error loading timetable: {String(fetchError)}
        </p>
      </div>
    );
  }

  if (groupedDates.length === 0) {
    return (
      <div className="timetable-wrapper">
        <p className="cell-center py-6">No exam schedule entries found.</p>
      </div>
    );
  }

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="timetable-wrapper">
      {/* Action Bar (hidden on print) */}
      <div
        className="no-print"
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "12px",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "16px",
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "16px",
            alignItems: "center",
          }}
        >
          <label style={{ fontSize: "14px", fontWeight: 500 }}>
            Semester:{" "}
            <select
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
              style={{
                marginLeft: "6px",
                padding: "6px 10px",
                border: "1px solid #cbd5e1",
                borderRadius: "6px",
                background: "#fff",
              }}
            >
              <option value="FIRST">FIRST</option>
              <option value="SECOND">SECOND</option>
            </select>
          </label>

          <label style={{ fontSize: "14px", fontWeight: 500 }}>
            Dates per A4 page:{" "}
            <select
              value={datesPerPage}
              onChange={(e) => setDatesPerPage(Number(e.target.value))}
              style={{
                marginLeft: "6px",
                padding: "6px 10px",
                border: "1px solid #cbd5e1",
                borderRadius: "6px",
                background: "#fff",
              }}
            >
              <option value={5}>5 dates</option>
              <option value={6}>6 dates</option>
              <option value={7}>7 dates</option>
              <option value={8}>8 dates</option>
              <option value={10}>10 dates</option>
            </select>
          </label>
        </div>

        <button
          type="button"
          onClick={handlePrint}
          style={{
            padding: "10px 18px",
            background: "#0284c7",
            color: "#fff",
            border: "none",
            borderRadius: "6px",
            cursor: "pointer",
            fontWeight: "bold",
          }}
        >
          Print / Download PDF ({pages.length}{" "}
          {pages.length === 1 ? "page" : "pages"})
        </button>
      </div>

      {/* Multi-Page Printable Document */}
      <div className="timetable-document" id="printable-timetable">
        {pages.map((pageDateGroups, pageIndex) => (
          <section key={`page-${pageIndex + 1}`} className="timetable-page">
            {pageIndex === 0 && (
              <div className="timetable-header">
                <h1>
                  {derivedSession} SESSION – {semester} SEMESTER
                </h1>
                <h2>FINAL EXAMINATIONS TIMETABLE</h2>
              </div>
            )}

            <table className="official-table">
              <thead>
                <tr>
                  <th className="col-date">DATE</th>
                  <th className="col-time">TIME</th>
                  <th className="col-courses">COURSES</th>
                  <th className="col-enrol">ENROL.</th>
                  <th className="col-venue">VENUE</th>
                  <th className="col-invig">INVIGILATORS</th>
                </tr>
              </thead>
              {pageDateGroups.map((dateGroup) => {
                const { day, formatted } = formatDateParts(
                  dateGroup.dateKey,
                  dateGroup.dayOfWeek,
                );
                const span = dateGroup.slots.length;

                return (
                  <tbody key={dateGroup.dateKey} className="date-group-tbody">
                    {dateGroup.slots.map((entry, idx) => (
                      <tr key={`${dateGroup.dateKey}-${entry.slot}-${idx}`}>
                        {idx === 0 && (
                          <td rowSpan={span} className="col-date cell-center">
                            {day}
                            {day && formatted && <br />}
                            {formatted}
                          </td>
                        )}
                        <td className="col-time cell-center">{entry.slot}</td>
                        <td className="col-courses">
                          {entry.courses.map((line, lineIdx) => (
                            <span key={lineIdx} className="course-line">
                              {line}
                            </span>
                          ))}
                        </td>
                        <td className="col-enrol">{entry.totalEnrol}</td>
                        <td className="col-venue">{entry.venues}</td>
                        <td className="col-invig">{entry.invigilators}</td>
                      </tr>
                    ))}
                  </tbody>
                );
              })}
            </table>

            <div className="page-footer">
              <span>
                {derivedSession} Session • {semester} Semester
              </span>
              <span>
                Page {pageIndex + 1} of {pages.length}
              </span>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
