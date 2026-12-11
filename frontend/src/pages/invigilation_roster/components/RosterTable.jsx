import { useEffect, useMemo, useState } from "react";

import { SearchIcon } from "lucide-react";
import { toast } from "react-toastify";

import { Pagination } from "../../../component/Pagination";
import { SelectOptions } from "../../../component/selectOption";
import { Table, TableWrapper } from "../../../component/Table";
import { API_ENDPOINTS } from "../../../config/api";
import { useFetch } from "../../../fetch/useFetch";

export const RosterTable = () => {
  const [searchDuty, setSearchDuty] = useState("");
  const [selectedHall, setSelectedHall] = useState("all");
  const [selectedDate, setSelectedDate] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  const rosterUrl = selectedDate
    ? `${API_ENDPOINTS.INVIGILATION_ROOSTER}?date=${selectedDate}`
    : API_ENDPOINTS.INVIGILATION_ROOSTER;

  // 1. Fetch duties
  const {
    data: dutys,
    error: roosterError,
    isLoading: isRoosterLoading,
  } = useFetch(rosterUrl, "roster");

  // Handle errors
  useEffect(() => {
    if (roosterError) {
      toast.error(roosterError);
    }
  }, [roosterError]);

  // Filter duties by venue and search input
  const FilteredDuties = useMemo(() => {
    if (!Array.isArray(dutys)) return [];

    const q = searchDuty.trim().toLowerCase();

    return dutys.filter((schedule) => {
      const matchesDept =
        selectedHall === "all" || selectedHall === schedule.hall_code;

      const matchesSearch =
        !q ||
        schedule.course_code?.toLowerCase().includes(q) ||
        schedule.course_title?.toLowerCase().includes(q) ||
        schedule.hall_name?.toLowerCase().includes(q) ||
        schedule.lead_invigilator?.toLowerCase().includes(q) ||
        schedule.assisting_lecturers?.some((s) =>
          s.name?.toLowerCase().includes(q),
        );

      return matchesDept && matchesSearch;
    });
  }, [dutys, selectedHall, searchDuty]);

  //Extract unique hall objects so dept.hall_id, dept.hall_name, and dept.hall_code work
  const uniqueHalls = useMemo(() => {
    if (!Array.isArray(dutys)) return [];
    const seen = new Map();
    dutys.forEach((d) => {
      if (d.hall_code && !seen.has(d.hall_code)) {
        seen.set(d.hall_code, {
          hall_id: d.hall_id,
          hall_name: d.hall_name,
          hall_code: d.hall_code,
        });
      }
    });
    return Array.from(seen.values());
  }, [dutys]);

  // Pagination
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const DisplayDuties = FilteredDuties.slice(startIndex, endIndex);
  const totalPages = Math.ceil(FilteredDuties.length / itemsPerPage);

  // Reset to page 1 whenever filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedHall, selectedDate, searchDuty]);

  const handleChange = (e) => {
    setSearchDuty(e.target.value);
  };

  return (
    <div className="w-full">
      <div className="flex flex-col sm:flex-row gap-4 w-full sm:justify-between sm:items-center pb-4 my-2">
        <div className="flex flex-col sm:flex-row gap-4 sm:items-center">
          {/* Search bar */}
          <div className="relative flex items-center py-2 px-4 rounded-sm border border-border bg-bg max-h-9">
            <SearchIcon className="absolute w-4 h-4 left-2.5 top-2.5 text-slate-400" />
            <input
              type="search"
              name="searchduty"
              id="searchduty"
              placeholder="Search course, hall, lecturer..."
              value={searchDuty}
              onChange={handleChange}
              className="w-full bg-none focus:outline-none pl-4 text-sm"
            />
          </div>

          {/* Exam day picker */}
          <div className="flex items-center gap-2 py-1.5 px-3 rounded-sm border border-border bg-bg max-h-9">
            <input
              type="date"
              name="examDate"
              id="examDate"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="font-sans text-sm text-text outline-none bg-transparent"
            />
            {selectedDate && (
              <button
                type="button"
                onClick={() => setSelectedDate("")}
                className="text-xs text-accent hover:underline cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>

          {/* Venue picker */}
          <div className="py-2 px-4 rounded-sm border border-border bg-bg">
            <SelectOptions
              value={selectedHall}
              onChange={(e) => setSelectedHall(e.target.value)}
              className="font-sans w-full regular text-sm leading-5 text-text outline-none"
            >
              <option value="all">Venue (All Halls)</option>
              {uniqueHalls.map((dept) => (
                <option key={dept.hall_id} value={dept.hall_code}>
                  {dept.hall_name} — {dept.hall_code}
                </option>
              ))}
            </SelectOptions>
          </div>
        </div>
      </div>

      {isRoosterLoading ? (
        <div className="p-6 text-center text-sm text-slate-500">
          Loading invigilation roster...
        </div>
      ) : (
        <TableWrapper>
          <div className="flex gap-3 items-center justify-between py-5 px-4">
            <div className="flex flex-col gap-1">
              <p className="text-[#0B1C30] font-inter font-semibold text-base leading-6">
                Scheduled Exam Duty Allocations
              </p>
              <span className="text-[#3E4850] jetbrainsmono font-medium text-xs leading-4">
                Faculty of Arts and Islamic Studies Examination Period
              </span>
            </div>
            <div className="bg-[#DAE2FD] px-2.5 py-1 rounded-lg font-inter font-semibold text-xs leading-4 text-[#131B2E]">
              showing {FilteredDuties.length === 0 ? 0 : startIndex + 1} to{" "}
              {Math.min(endIndex, FilteredDuties.length)} of{" "}
              {FilteredDuties.length} entries
            </div>
          </div>
          <Table>
            <thead>
              <tr className="bg-[#F8FAFC] border-y border-y-[#CBD5E1] text-left text-text-h font-sans font-bold text-xs leading-4 tracking-wide">
                <td className="px-3 py-3 text-wrap whitespace-nowrap">
                  DATE & SESSION
                </td>
                <td className="px-4 py-3 whitespace-wrap">COURSE</td>
                <td className="px-4 py-3 whitespace-nowrap">
                  VENUE & CAPACITY
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  LEAD INVIGILATOR
                </td>
                <td className="px-4 py-3 whitespace-nowrap">ASSISTING STAFF</td>
              </tr>
            </thead>
            <tbody>
              {DisplayDuties.map((duty, index) => (
                <tr
                  key={`${duty.course_id}-${duty.hall_id}-${index}`}
                  className={`text-left align-top ${
                    DisplayDuties.length - 1 === index
                      ? ""
                      : "border-b border-b-border"
                  }`}
                >
                  {/* Date & Session */}
                  <td className="px-4 py-3">
                    <div className="flex flex-col gap-1">
                      <p className="text-text font-inter font-semibold text-xs">
                        {new Date(duty.exam_date).toLocaleDateString("en-CA")}
                      </p>
                      <span className="bg-[#DCE9FF] px-2 py-0.5 rounded text-[11px] text-[#0B1C30] w-fit">
                        {duty.session_time}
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
                    </div>
                  </td>

                  {/* Venue & Capacity */}
                  <td className="px-4 py-3">
                    <div className="flex flex-col gap-1">
                      <p className="font-inter font-semibold text-xs text-[#0B1C30]">
                        {duty.hall_name}
                      </p>
                      <span className="text-[#3E4850] font-inter font-medium text-[10px] bg-[#E5EEFF] px-2 py-0.5 rounded w-fit">
                        Cap: {duty.exam_capacity}
                      </span>
                    </div>
                  </td>

                  {/* Lead Invigilator */}
                  <td className="px-4 py-3 font-inter font-semibold text-xs text-[#0B1C30]">
                    {duty.lead_invigilator ? (
                      duty.lead_invigilator
                    ) : (
                      <span className="text-gray-400 italic">Unassigned</span>
                    )}
                  </td>

                  {/* Assisting Staff */}
                  <td className="px-4 py-3">
                    <div className="flex flex-col gap-1">
                      {duty.assisting_lecturers &&
                      duty.assisting_lecturers.length > 0 ? (
                        duty.assisting_lecturers.map((staff, idx) => (
                          <div
                            key={idx}
                            className="px-2 py-0.5 bg-[#E5EEFF] text-[#0B1C30] font-inter font-medium text-[11px] rounded w-fit"
                          >
                            {staff.name}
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
              ))}
            </tbody>
          </Table>
          <div className="flex justify-between items-center whitespace-nowrap gap-4 py-3 px-4 bg-[#F8FAFC] border-t border-t-[#CBD5E1]">
            <div className="font-sans regular text-sm leading-5 text-text-h">
              showing {FilteredDuties.length === 0 ? 0 : startIndex + 1} to{" "}
              {Math.min(endIndex, FilteredDuties.length)} of{" "}
              {FilteredDuties.length} duties assignments
            </div>
            <Pagination
              page={currentPage}
              totalPage={totalPages}
              onChange={(value) => setCurrentPage(value)}
            />
          </div>
        </TableWrapper>
      )}
    </div>
  );
};
