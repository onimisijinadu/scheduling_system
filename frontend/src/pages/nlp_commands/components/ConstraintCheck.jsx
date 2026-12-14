import {
  Braces,
  CheckCircle,
  Send,
  XCircle,
} from 'lucide-react';

const fallbackData = {
  intent: "AWAITING_COMMAND",
  course_code: "—",
  source_day: "—",
  source_session: "—",
  destination_day: "—",
  destination_session: "—",
  reason: "No command executed yet",
};

export const ConstraintCheck = ({
  handleSubmit,
  conflictMessages,
  parsedData,
  disabled = false,
}) => {
  const activeData = { ...fallbackData, ...(parsedData || {}) };

  return (
    <div className="flex flex-col gap-4 p-3 w-full lg:max-w-[540px] max-h-[716px] bg-[#FFFFFF] border border-[#BDC8D1] rounded-md">
      <div className="flex items-center gap-3 pb-4 border-b border-b-[#BDC8D1]">
        <Braces className="w-5 h-5 text-[#00658D]" />
        <p className="font-inter font-semibold text-base leading-6 text-[#0B1C30]">
          Parsed Parameter & Constraints
        </p>
      </div>

      {/* Parsed parameters */}
      <div className="max-h-[250px] pb-6">
        <div className="relative flex flex-col gap-3 max-h-[226px] p-4 bg-[#F8F9FF] border border-[#BDC8D1]">
          <div className="absolute left-0 h-full top-0 bg-[#00AEEF] w-2" />
          <p className="w-full text-[#00658D] jetbrainsmono font-medium text-xs sm:text-sm uppercase leading-4">
            <span className="w-[100px] text-[#565E74] sm:pr-7">INTENT:</span>{" "}
            {activeData.intent || activeData.action}
          </p>
          <p className="w-full text-[#0B1C30] jetbrainsmono font-medium text-xs sm:text-sm leading-4">
            <span className="w-[100px] text-[#565E74] sm:pr-7">TARGET:</span>{" "}
            {activeData.course_code || "—"}
          </p>
          <p className="w-full text-[#0B1C30] jetbrainsmono font-medium text-xs sm:text-sm leading-4">
            <span className="w-[100px] text-[#565E74] sm:pr-7">SOURCE:</span>{" "}
            <strike>
              {activeData.source_day !== "—"
                ? `Day ${activeData.source_day}, ${activeData.source_session}`
                : "Current Slot"}
            </strike>
          </p>
          <p className="w-full text-[#0B1C30] jetbrainsmono font-medium text-xs sm:text-sm leading-4">
            <span className="w-[100px] text-[#565E74] sm:pr-7">
              DESTINATION:
            </span>{" "}
            {activeData.target_date ||
              (activeData.destination_day !== "—"
                ? `Day ${activeData.destination_day}, ${activeData.destination_session}`
                : "—")}
          </p>
          <p className="w-full text-[#0B1C30] jetbrainsmono font-medium text-xs sm:text-sm leading-4">
            <span className="w-[100px] text-[#565E74] sm:pr-7">REASON:</span>{" "}
            &quot;
            {activeData.reason ||
              activeData.target_hall_name ||
              "Timetable adjustment"}
            &quot;
          </p>
        </div>
      </div>

      {/* Constraint Validation */}
      <div>
        <div className="max-w-[340.67px] max-h-[28px] pb-3 text-[#565E74]">
          <p className="font-inter font-bold text-xs sm:text-sm leading-4 tracking-[0.6px]">
            Greedy Constraint Validation
          </p>
        </div>
        <article className="flex flex-col gap-2 pb-7 border-b border-b-[#BDC8D1]">
          {Array.isArray(conflictMessages) && conflictMessages.length > 0 ? (
            conflictMessages.map((item, index) => {
              const statusLabel = item.status || "Conflict";
              const isSuccess = statusLabel.toLowerCase() === "success";
              const detailText =
                item.violations ||
                item.message ||
                "Constraint violation detected";

              return (
                <div
                  key={index}
                  className="flex justify-between gap-3 items-center bg-[#F8F9FF] border border-[#BDC8D1] rounded-md p-3"
                >
                  <div
                    className={`flex items-center gap-1 ${
                      isSuccess ? "text-[#059669]" : "text-red/90"
                    }`}
                  >
                    {isSuccess ? (
                      <CheckCircle className="w-3 h-3 text-[#059669] shrink-0" />
                    ) : (
                      <XCircle className="w-3 h-3 text-red/90 shrink-0" />
                    )}
                    <p className="font-inter regular text-sm leading-5 text-[#0B1C30]">
                      {detailText}
                    </p>
                  </div>
                  <span
                    className={`${
                      isSuccess
                        ? "text-[#059669] bg-[#D1FAE5]"
                        : "text-red/90 bg-red/20"
                    } rounded-md px-2 py-1 text-xs font-medium shrink-0`}
                  >
                    {statusLabel}
                  </span>
                </div>
              );
            })
          ) : (
            <p className="text-xs text-[#565E74] italic">
              Constraint check results will appear here after running a command.
            </p>
          )}
        </article>
      </div>

      {/* Confirm & Apply */}
      <div className="w-full">
        <button
          type="button"
          onClick={handleSubmit}
          disabled={disabled}
          className="flex items-center justify-center bg-accent text-white py-3 px-4 rounded-md hover:bg-[#1A2C4A] focus:outline-none focus:ring-2 focus:ring-accents w-full disabled:opacity-50 cursor-pointer"
        >
          <Send className="w-4 h-4 mr-2" /> Confirm &amp; Apply
        </button>
      </div>
    </div>
  );
};
