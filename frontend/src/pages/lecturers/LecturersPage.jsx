import { useEffect } from "react";

import { toast } from "react-toastify";

import { API_ENDPOINTS } from "../../config/api";
import { useFetch } from "../../fetch/useFetch";
import { DutiesTable } from "./components/DutiesTable";
import { Header } from "./components/LecturerHeader";
import { Profile } from "./components/LecturerProfile";

const schedule = [
  {
    course_id: 2,
    lecturer_id: 4,
    hall_id: 2,
    hall_name: "Twin Theatre",
    exam_capacity: 250,
    exam_date: "Oct 12, 2026",
    session_time: "08:30 AM - 11:30 AM",
    is_lead: true,
  },
  {
    course_id: 3,
    lecturer_id: 4,
    hall_id: 1,
    hall_name: "FCS Lab 1",
    exam_capacity: 50,
    exam_date: "Oct 14, 2026",
    session_time: "02:00 PM - 05:00 PM",
    is_lead: false,
  },
  {
    course_id: 4,
    lecturer_id: 4,
    hall_id: 3,
    hall_name: "Musa Abdullahi Auditorium",
    exam_capacity: 500,
    exam_date: "Oct 15, 2026",
    session_time: "08:30 AM - 11:30 AM",
    is_lead: true,
  },
  {
    course_id: 6,
    lecturer_id: 4,
    hall_id: 5,
    hall_name: "New Site Hall B",
    exam_capacity: 150,
    exam_date: "Oct 18, 2026",
    session_time: "11:30 AM - 02:30 PM",
    is_lead: false,
  },
  {
    course_id: 9,
    lecturer_id: 4,
    hall_id: 6,
    hall_name: "CIT",
    exam_capacity: 350,
    exam_date: "Oct 19, 2026",
    session_time: "08:30 AM - 11:30 AM",
    is_lead: false,
  },
  {
    course_id: 10,
    lecturer_id: 4,
    hall_id: 7,
    hall_name: "LRM",
    exam_capacity: 50,
    exam_date: "Oct 20, 2026",
    session_time: "02:00 PM - 3:00 PM",
    is_lead: false,
  },
];

export const LecturersPage = () => {
  const {
    data: fetchLecturer,
    error: fetchError,
    isLoading: loadingFetch,
  } = useFetch(`${API_ENDPOINTS.LECTURERS}/my-profile`, "lecturer");

  // Only build the URL once user_id (or lecturer id) is loaded
  // const lecturerId = fetchLecturer?.user_id || fetchLecturer?.id;
  // const rosterUrl = lecturerId
  //   ? `${API_ENDPOINTS.INVIGILATION_ROOSTER}/${lecturerId}`
  //   : null;

  const {
    data: fetchRoster,
    error: rosterFetchError,
    isLoading: loadingRoster,
  } = useFetch(`${API_ENDPOINTS.INVIGILATION_ROOSTER}/my-roster`, "roster");

  useEffect(() => {
    const activeError = fetchError || rosterFetchError;

    if (activeError) {
      toast.error(activeError);
      return;
    }
  }, [fetchError, rosterFetchError]);

  if (loadingFetch || loadingRoster) {
    return (
      <div className="flex justify-center items-center m-auto w-full">
        <span className="flex items-center rounded-full w-20 h-20 border-3 border-slate-300 border-t-accent animate-spin"></span>
      </div>
    );
  }

  console.log(fetchRoster);

  return (
    <div className="flex flex-col gap-4 md:p-[32px] mx-auto">
      <Header activeUser={fetchLecturer} />
      <div className="flex flex-col justify-between md:flex-row gap-4">
        <Profile user={fetchLecturer} isLoading={loadingFetch} />
        <DutiesTable schedule={fetchRoster || []} isLoading={loadingRoster} />
      </div>
    </div>
  );
};
// export const LecturersPage = () => {
//   // const { user } = useAuth();

//   // const id = user?.id;
//   // console.log(Number(id));
//   // console.log(user);

//   const {
//     data: fetchLecturer,
//     error: fetchError,
//     isLoading: loadingFetch,
//   } = useFetch(`${API_ENDPOINTS.LECTURERS}/my-profile`, "lecturer");

//   console.log(fetchLecturer?.user_id);

//   // const {
//   //   data: fectRoster,
//   //   error: rosterFetchError,
//   //   isLoading: leadingRoster,
//   // } = useFetch(
//   //   `${API_ENDPOINTS.INVIGILATION_ROOSTER}/${fetchLecturer?.user_id}`,
//   //   "roster",
//   // );

//   if (loadingFetch) {
//     return (
//       <div className="flex justify-center items-center m-auto w-full">
//         <span className="flex items-center rounded-full w-20 h-20 border-3 border-slate-300 border-t-accent animate-spin"></span>
//       </div>
//     );
//   }

//   return (
//     <div className="flex flex-col gap-4 md:p-[32px] mx-auto">
//       <Header activeUser={fetchLecturer} />
//       <div className="flex flex-col justify-between md:flex-row gap-4">
//         <Profile user={fetchLecturer} />
//         <DutiesTable schedule={schedule} />
//       </div>
//     </div>
//   );
// };
