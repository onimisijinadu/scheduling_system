import { useState } from 'react';

import { usetimetable } from '../../../context/useContext';
import { parseBlockDate } from '../../../utils/ParseDate';

export const UpcomingSessions = () => {
  const { timeTable, fetchError, timetableLoading, refreshData } =
    usetimetable();

  const [viewAll, setViewAll] = useState(false);
  // useEffect(() => {
  //   refreshData;
  // }, []);

  const today = new Date().toLocaleDateString("en-CA");

  const tomorrowDate = new Date();
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);

  const tomorrow = tomorrowDate.toLocaleDateString("en-CA");

  const upcomingSessions = timeTable.filter(
    (s) =>
      s.exam_date.split("T")[0] >= today &&
      s.exam_date.split("T")[0] <= tomorrow,
  );

  const handleClick = () => {
    setViewAll((prev) => !prev);
  };

  const finalSession = viewAll
    ? upcomingSessions
    : upcomingSessions.slice(0, 3);

  // console.log("TODAY:", today);
  // console.log("TOMORROW:", tomorrow);

  // console.log(
  //   "EXAM DATES:",
  //   timeTable.map((s) => s.exam_date.split("T")[0]),
  // );

  if (timetableLoading) {
    return (
      <p className="w-full animate-pulse">Loading examination sessions...</p>
    );
  }

  if (fetchError) {
    return <p className="w-full">Failed to load timetable.</p>;
  }

  if (upcomingSessions.length === 0) {
    return <p className="w-full">No upcoming examination sessions.</p>;
  }

  return (
    <div className="w-full ">
      <header className="flex justify-between items-center gap-4 pb-2">
        <p className="font-sans font-semibold text-base leading-6 text-text">
          Upcoming Sessions
        </p>
        <button
          onClick={handleClick}
          className="cursor-pointer bg-none border-0 text-xs font-sans font-bold leading-4 tracking-[0.6px] text-[#00658D]"
        >
          {viewAll ? "Show Less" : "View All"}
        </button>
      </header>
      <div className="rounded-xs border border-border flex flex-col">
        {finalSession.map((item, index) => {
          const { month, day } = parseBlockDate(item.exam_date);
          //   console.log(month, day);
          return (
            <div
              key={item.course_id}
              className={`flex gap-4 items-center text-center p-4 bg-bg  ${index === upcomingSessions.length - 1 ? "" : "border-b border-b-border"}`}
            >
              <div className="flex flex-col jetbrainsmono font-medium text-xs leading-4 w-fit h-full px-3 py-1 bg-[#E5EEFF] border border-border">
                <span className="text-accent-text">{month}</span>
                <span className="text-text font-semibold leading-6 font-sans text-base ">
                  {day}
                </span>
              </div>
              <div className="text-left">
                <p className="font-sans font-bold text-sm leading-5 text-text">
                  {item.days_of_week} ({item.session_time})
                </p>
                <p className="font-sans regular text-sm leading-5 text-text-h">
                  {/* {item.exams_count} Exams • */}
                  {item.venues.length} Venues
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
