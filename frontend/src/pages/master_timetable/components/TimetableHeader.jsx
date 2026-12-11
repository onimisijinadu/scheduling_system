import { PrintIcon } from "../../../component/Icons";

const sessions = [
  {
    session: "2027/2028",
    semester: "Semester II",
  },
  {
    session: "2027/2028",
    semester: "Semester I",
  },
  {
    session: "2026/2027",
    semester: "Semester II",
  },
  {
    session: "2026/2027",
    semester: "Semester I",
  },
  {
    session: "2025/2026",
    semester: "Semester II",
  },
  {
    session: "2025/2026",
    semester: "Semester I",
  },
];

export const TimetableHeader = () => {
  return (
    <div className="flex justify-between items-left md:items-center flex-wrap lg:flex-nowrap gap-3 ">
      <div className="w-full max-w-[500px]">
        <h1 className="font-inter font-bold text-2xl leading-9 text-[#0B1C30]">
          Examination Timetable
        </h1>
        <p className="font-inter regular text-sm leading-5 text[#3E4850]">
          Genrate and view the examination timetable for all courses in the
          selected academic session.
        </p>
      </div>
      <div className="flex flex-wrap md:flex-nowrap gap-3 items-center lg:max-w-[445.45px]">
        {/* print roster button */}
        <div className="bg-[#FFFFFF] hover:bg-black/5 border border-[#BDC8D1] rounded-lg">
          <button
            type="download"
            className="flex gap-2 items-center px-3 py-2 w-full"
          >
            <PrintIcon className="w-3 h-3" />
            <p className="font-inter font-medium text-sm leading-5 text-[#0B1C30]">
              Print/Export PDF
            </p>
          </button>
        </div>
      </div>
    </div>
  );
};
