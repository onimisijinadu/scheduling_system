import {
  useEffect,
  useMemo,
  useState,
} from 'react';

import { SearchIcon } from 'lucide-react';

import { Pagination } from '../../../component/Pagination';
import { SelectOptions } from '../../../component/selectOption';
import {
  Table,
  TableWrapper,
} from '../../../component/Table';
import { invigilation_assignments } from '../../invigilation_roster/data/data';

// import { API_ENDPOINTS } from '../../../config/api';
// import {
//   PostRequest,
//   useDeleteRequest,
//   usePutRequest,
// } from '../../../fetch/postRequest';
// import { useFetch } from '../../../fetch/useFetch';

export const TimetableView = () => {
  // 1. Fetch dutys
  // const {
  //   data: dutys,
  //   error: coursesError,
  //   isLoading: isCoursesLoading,
  //   setData: setCourses,
  // } = useFetch(API_ENDPOINTS.COURSES, "courses");
  // // console.log(courses);

  // // Combined loading state for initial page render
  // const isLoading =
  //   isCoursesLoading ||
  //   isDeptsLoading ||
  //   isLecturersLoading ||
  //   uploadIsLoading ||
  //   updateCourseLoading ||
  //   isDeleting;

  // // Handle errors
  // useEffect(() => {
  //   const activeError =
  //     coursesError ||
  //     deptsError ||
  //     lecturersError ||
  //     uploadError ||
  //     courseUpdateError ||
  //     errorOnDelete;
  //   if (activeError) {
  //     toast.error(activeError);
  //   }
  // }, [
  //   coursesError,
  //   deptsError,
  //   lecturersError,
  //   uploadError,
  //   courseUpdateError,
  //   errorOnDelete,
  // ]);

  const [searchDuty, setSearchDuty] = useState("");
  const [selectedDept, setSelectedDept] = useState("all");
  const [selectedLevel, setSelectedLevel] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  //function to filter course by department and levels
  const FilteredDuties = useMemo(() => {
    if (!Array.isArray(invigilation_assignments)) return [];

    return invigilation_assignments.filter((course) => {
      const matchesDept =
        selectedDept === "all" || selectedDept === course.code;

      const matchesLevel =
        selectedLevel === "all" ||
        Number(selectedLevel) === course.course_level;

      return matchesDept && matchesLevel;
    });
  }, [invigilation_assignments, selectedDept, selectedLevel, searchDuty]);

  // function for display Duties
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const DisplayDuties = FilteredDuties.slice(startIndex, endIndex);
  const totalPages = Math.ceil(FilteredDuties.length / itemsPerPage);

  // Reset to page 1 whenever filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedDept, selectedLevel]);

  // if (isLoading) {
  //   return (
  //     <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
  //       <div className="h-7 w-7 animate-spin rounded-full border-2 border-slate-300 border-t-accent" />
  //       <span>Loading...</span>
  //     </div>
  //   );
  // }

  const handleChange = (e) => {
    const { value } = e.target;
    setSearchDuty(value);
  };

  return (
    <div className="w-full">
      <div className="flex flex-col sm:flex-row  gap-4 w-full sm:justify-between  sm:items-center pb-4 my-2">
        <div className="flex flex-col sm:flex-row gap-4 sm:items-center">
          {/* {Search bar} */}
          <div className="relative flex items-center py-2 px-4 rounded-sm border border-border bg-bg max-h-9">
            <SearchIcon className="absolute w-4 h-4 left-2.5 top-2" />
            <input
              type="search"
              name="searchduty"
              id="searchduty"
              value={searchDuty}
              onChange={handleChange}
              className="w-full bg-none focus:outline-none pl-3.5"
            />
          </div>
          {/* department picker */}
          <div className="py-2 px-4 rounded-sm border border-border bg-bg">
            <SelectOptions
              onChange={(e) => setSelectedDept(e.target.value)}
              className="font-sans w-full regular text-sm leading-5 text-text outline-none"
            >
              <option value="all">All Department</option>
              <option value="CSC">Computer Science</option>
              <option value="CBS">Cyber Security</option>
              <option value="SWE">Software Enginerring</option>
              <option value="IT">Information Technology</option>
            </SelectOptions>
          </div>
          {/* exam day picker */}
          <div className="py-2 px-4 rounded-sm border border-border bg-bg">
            <SelectOptions
              onChange={(e) => setSelectedLevel(e.target.value)}
              className="font-sans w-full regular text-sm leading-5 text-text outline-none"
            >
              <option value="all">Exam Day</option>
              <option value="100">Level One</option>
              <option value="200">Level Two</option>
              <option value="300">Level Three</option>
              <option value="400">Level Four</option>
            </SelectOptions>
          </div>
          {/* Venue picker */}
          <div className="py-2 px-4 rounded-sm border border-border bg-bg">
            <SelectOptions
              onChange={(e) => setSelectedLevel(e.target.value)}
              className="font-sans w-full regular text-sm leading-5 text-text outline-none"
            >
              <option value="all">Venue (All Halls)</option>
              <option value="100">Level One</option>
              <option value="200">Level Two</option>
              <option value="300">Level Three</option>
              <option value="400">Level Four</option>
            </SelectOptions>
          </div>
        </div>
      </div>
      {/* {!isLoading && ( */}
      <TableWrapper>
        <div className="flex gap-3 items-center justify-between py-5 px-4">
          <div className="flex flex-col gap-1">
            <p className="text-[#0B1C30] font-inter font-semibold text-base leading-6">
              Scheduled Exam Duty Allocations
            </p>
            <span className="text-[#3E4850] jetbrainsmono font-medium leading-xs leading-4">
              Faculty of Computing Examination Period . Sesmter II
            </span>
          </div>
          <div className="bg-[#DAE2FD] px-2.5 py-1 rounded-lg font-inter font-semibold text-xs leading-4 text-[#131B2E]">
            showing {FilteredDuties.length === 0 ? 0 : startIndex + 1} to{" "}
            {Math.ceil(endIndex, FilteredDuties)} of {FilteredDuties.length}{" "}
            entries
          </div>
        </div>
        <Table>
          <thead>
            <tr className="bg-[#F8FAFC] border-y border-y-[#CBD5E1] text-left text-text-h font-sans font-bold text-xs leading-4 tracking-wide">
              <td className="px-3 py-3 text-wrap whitespace-nowrap">
                DATE & SESSION
              </td>
              <td className="px-4 py-3 whitespace-wrap">COURSE & lEVEL</td>
              <td className="px-4 py-3 whitespace-nowrap">VENUE & CAPACITY</td>
              <td className="px-4 py-3 whitespace-nowrap">LEAD INVIGILATOR</td>
              <td className="px-4 py-3 whitespace-nowrap">ASSISTING STAFF</td>
            </tr>
          </thead>
          <tbody>
            {DisplayDuties.map((duty, index) => {
              // Find the lead invigilator from the lecturers array
              const leadLecturer = duty.lecturers?.find((l) => l.is_Lead);

              // Filter out everyone else to get assisting staff
              const assistingStaff = duty.lecturers?.filter((l) => !l.is_Lead);

              return (
                <tr
                  key={duty.id}
                  className={`text-left align-top ${DisplayDuties.length - 1 === index ? "" : "border-b border-b-border"}`}
                >
                  {/* Date & Session */}
                  <td className="px-4 py-3">
                    <div className="flex flex-col gap-1">
                      <p className="text-text font-inter font-semibold text-xs">
                        {duty.exam_date}
                      </p>
                      <span className="bg-[#DCE9FF] px-2 py-0.5 rounded text-[11px] text-[#0B1C30] w-fit">
                        {duty.session} ({duty.session_time})
                      </span>
                    </div>
                  </td>

                  {/* Course & Level */}
                  <td className="px-4 py-3">
                    <div className="flex flex-col gap-0.5">
                      <p className="text-[#00658D] jetbrainsmono font-semibold text-sm">
                        {duty.course_code}
                      </p>
                      <p className="font-inter font-medium text-xs text-[#0B1C30]">
                        {duty.course_title}
                      </p>
                      <span className="text-[#3E4850] text-[11px] font-medium">
                        . Lvl {duty.level}
                      </span>
                    </div>
                  </td>

                  {/* Venue & Capacity */}
                  <td className="px-4 py-3">
                    <div className="flex flex-col gap-1">
                      <p className="font-inter font-semibold text-xs text-[#0B1C30]">
                        {duty.hall_name}
                      </p>
                      <span className="text-[#3E4850] font-inter font-medium text-[10px] bg-[#E5EEFF] px-2 py-0.5 rounded w-fit">
                        Cap: {duty.exam_capcity}
                      </span>
                    </div>
                  </td>

                  {/* Lead Invigilator */}
                  <td className="px-4 py-3 font-inter font-semibold text-xs text-[#0B1C30]">
                    {leadLecturer ? (
                      leadLecturer.full_name
                    ) : (
                      <span className="text-gray-400 italic">Unassigned</span>
                    )}
                  </td>

                  {/* Assisting Staff */}
                  <td className="px-4 py-3">
                    <div className="flex flex-col gap-1">
                      {assistingStaff && assistingStaff.length > 0 ? (
                        assistingStaff.map((staff, idx) => (
                          <div
                            key={idx}
                            className="px-2 py-0.5 bg-[#E5EEFF] text-[#0B1C30] font-inter font-medium text-[11px] rounded w-fit"
                          >
                            {staff.full_name}
                          </div>
                        ))
                      ) : (
                        <span className="text-gray-400 italic text-xs">
                          None
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </Table>
        <div className="flex justify-between items-center whitespace-nowrap gap-4 py-3  px-4 bg-[#F8FAFC] border-t border-t-[#CBD5E1]">
          <div className="font-sans regular text-sm leading-5 text-text-h">
            showing {FilteredDuties.length === 0 ? 0 : startIndex + 1} to{" "}
            {Math.ceil(endIndex, FilteredDuties)} of {FilteredDuties.length}{" "}
            duties assignments
          </div>
          <Pagination
            page={currentPage}
            totalPage={totalPages}
            onChange={(value) => setCurrentPage(value)}
          />
        </div>
      </TableWrapper>
      {/* )} */}
    </div>
  );
};
