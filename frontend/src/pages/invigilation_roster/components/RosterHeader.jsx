import {
  PrintIcon,
  SwapIcon,
} from '../../../component/Icons';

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

export const RosterHeader = () => {
  return (
    <div className="flex justify-between items-left md:items-center flex-wrap lg:flex-nowrap gap-3 ">
      <div>
        <h1 className="font-inter font-bold text-2xl leading-9 text-[#0B1C30]">
          Invigilation Duty Roster{" "}
          <strong className="text-red-600">Filter to be fixed.....</strong>
        </h1>
        <p className="font-inter regular text-sm leading-5 text[#3E4850]">
          Monitor, balance and reassign invigilation duties across faculty
          examination halls.
        </p>
      </div>
      <div className="flex flex-wrap gap-3 items-center lg:max-w-[445.45px]">
        {/* print roster button */}
        <div className="bg-[#FFFFFF] hover:bg-black/5 border border-[#BDC8D1] rounded-lg">
          <button
            type="download"
            className="flex gap-2 items-center px-3 py-2 w-full"
          >
            <PrintIcon className="w-3 h-3" />
            <p className="font-inter font-medium text-sm leading-5 text-[#0B1C30]">
              Print/Export Master PDF
            </p>
          </button>
        </div>
        {/* swap staff duties */}
        <div className="bg-[#00AEEF] hover:bg-accent/70  border border-[#BDC8D1] rounded-lg">
          <button
            type="button"
            className="flex gap-2 items-center px-4 py-2 w-full text-[#FFFFFF] hover:text-text/50"
          >
            <SwapIcon className="w-3 h-3" />
            <p className="  font-inter font-semibold text-sm leading-5">
              Quick Duty Swap
            </p>
          </button>
        </div>

        {/* section picker */}
        <div>
          <select className="bg-[#FFFFFF] border border-[#BDC8D1] px-3.5 py-2 w-full">
            <option>Select academic session</option>
            {sessions.map((item, idx) => {
              const semester = item.semester;
              return (
                <option key={idx} value={item.session}>
                  {item.session} - {semester}
                </option>
              );
            })}
          </select>
        </div>
      </div>
    </div>
  );
};
