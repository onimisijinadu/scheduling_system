import { useNavigate } from 'react-router';

import { PrintIcon } from '../../../component/Icons';

export const TimetableHeader = ({error, onClick}) => {
  const navigate = useNavigate();

  const handleDownload = () => navigate("/dashboard/timetable/export");
  return (
    <div className="flex justify-between items-left md:items-center flex-wrap lg:flex-nowrap gap-3 ">
      <div className="w-full max-w-[500px]">
        <h1 className="font-inter font-bold text-2xl leading-9 text-[#0B1C30]">
          Examination Timetable
        </h1>
        <p className="font-inter regular text-sm leading-5 text[#3E4850]">
          Generate and view the examination timetable for all courses in the
          selected academic session.
        </p>
      </div>
      <div className="flex flex-wrap md:flex-nowrap gap-3 items-center lg:max-w-[445.45px]">
        {error && (
            <div className="bg-[#FFFFFF] hover:bg-black/5 border border-[#BDC8D1] rounded-lg">
              <button
                type="download"
                onClick={onClick}
                className="flex gap-2 items-center px-3 py-2 w-full"
              >
                <PrintIcon className="w-3 h-3" />
                <p className="font-inter font-medium text-sm leading-5 text-[#0B1C30]">
                  View Warnings
                </p>
              </button>
            </div>
          )
        }
        
        <div className="bg-[#FFFFFF] hover:bg-black/5 border border-[#BDC8D1] rounded-lg">
          <button
            type="download"
            onClick={handleDownload}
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
