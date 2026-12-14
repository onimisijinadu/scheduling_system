import {
  CornerDownLeft,
  Info,
} from 'lucide-react';

const SAMPLE_COMMANDS = [
  {
    label: "Swap 2 Courses",
    query: "Swap CSC301 and CSC401",
  },
  {
    label: "Reschedule Exam",
    query: "Move CSC301 to 2026-12-17 afternoon",
  },
  {
    label: "Change Venue",
    query: "Move CSC301 to Twin Theatre",
  },
  {
    label: "Swap Invigilator",
    query: "Replace lecturer 4 with lecturer 7 on CSC301",
  },
];

export const NlpInterface = ({ text, setText, handleChange, handleSubmit }) => {
  const applySample = (query) => {
    if (typeof setText === "function") {
      setText(query);
    } else if (typeof handleChange === "function") {
      handleChange({ target: { value: query } });
    }
  };

  const handleKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      if (typeof handleSubmit === "function") {
        handleSubmit(e);
      }
    }
  };

  return (
    <div className="lg:max-w-[563px] h-fit p-4 flex flex-col gap-4 rounded-md border border-[#BDC8D1] bg-[#FFFFFF]">
      <div className="flex flex-wrap items-left gap-4 justify-between lg:items-center">
        <p className="text-[#0B1C30] font-inter font-semibold text-base leading-6">
          Instruction Input
        </p>
        <div className="flex max-w-fit gap-2 text-center items-center px-3 py-2 bg-[#EFF4FF] border border-[#BDC8D1]">
          <span className="w-2 h-2 rounded-full bg-accent" />
          <p className="font-inter whitespace-nowrap text-center font-bold text-xs leading-4 text-accent uppercase">
            GEMINI NLP PARSER ACTIVE
          </p>
        </div>
      </div>

      {/* Clear guide of supported command formats */}
      <div className="rounded-md bg-[#F8F9FF] border border-[#CBD5E1] p-3 text-xs text-[#3E4850] space-y-1">
        <div className="flex items-center gap-1.5 font-semibold text-[#0B1C30]">
          <Info className="w-3.5 h-3.5 text-[#00658D]" />
          Supported Commands
        </div>
        <p>
          • <strong>Swap courses:</strong> &ldquo;Swap CSC301 and CSC401&rdquo;
        </p>
        <p>
          • <strong>Reschedule exam:</strong> &ldquo;Move CSC301 to 2026-12-17
          afternoon&rdquo;
        </p>
        <p>
          • <strong>Change hall:</strong> &ldquo;Move CSC301 to Twin
          Theatre&rdquo;
        </p>
        <p>
          • <strong>Swap invigilator:</strong> &ldquo;Replace lecturer 4 with
          lecturer 7 on CSC301&rdquo;
        </p>
      </div>

      <div className="relative w-full lg:max-w-[503.33px] max-h-[246px] pb-2">
        <textarea
          id="nlp-instruction"
          value={text}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          rows={4}
          cols={40}
          placeholder="Type a command, e.g., Swap CSC301 and CSC401..."
          className="resize-none w-full lg:max-w-[503.33px] max-h-[240px] bg-[#F8F9FF] border border-[#BDC8D1] text-[#0B1C30] outline-none px-4 pt-3.5 pb-9 jetbrainsmono font-medium text-sm leading-5.5"
        />
        <div className="absolute bottom-4 right-2 flex items-center gap-1 pointer-events-none">
          <CornerDownLeft className="w-3 h-3 text-[#6E7881]" />
          <p className="font-inter text-xs leading-5 text-[#6E7881]">
            Press Ctrl+Enter to parse
          </p>
        </div>
      </div>

      {/* Clickable sample command chips */}
      <div className="w-full lg:max-w-[503.33px]">
        <p className="text-[#565E74] font-inter font-bold text-xs leading-4 mb-2.5">
          Click a Sample Command
        </p>
        <div className="flex flex-wrap gap-2">
          {SAMPLE_COMMANDS.map((sample) => (
            <button
              key={sample.label}
              type="button"
              onClick={() => applySample(sample.query)}
              className="px-3 py-1.5 cursor-pointer text-left bg-[#F8F9FF] hover:bg-[#EFF4FF] border border-[#BDC8D1] rounded text-xs font-medium text-[#0B1C30] jetbrainsmono"
            >
              {sample.query}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
