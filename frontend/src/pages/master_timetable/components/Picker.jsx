import { useState } from "react";

import { toast } from "react-toastify";

import { SelectOptions } from "../../../component/selectOption";

export const TimetablePicker = ({ onGenerate, isGenerating = false }) => {
  const [semester, setSemester] = useState("");
  const [startDate, setStartDate] = useState("");
  const [durationDays, setDurationDays] = useState(14);

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!semester) {
      return toast.error("Please select a semester");
    }
    if (!startDate) {
      return toast.error("Please select an exam start date");
    }
    if (!durationDays || Number(durationDays) < 1) {
      return toast.error("Total exam days must be at least 1");
    }

    // Passes the exact keys your Express controller expects
    onGenerate({
      semester,
      start_date: startDate,
      duration_days: Number(durationDays),
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-bg border border-border rounded-md p-4 mb-6 shadow-xs"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
        {/* 1. Semester Picker */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="semester"
            className="text-xs font-semibold uppercase tracking-wide text-text/80"
          >
            Semester
          </label>
          <div className="py-2 px-3 rounded-sm border border-border bg-white focus-within:border-accent">
            <SelectOptions
              id="semester"
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
              className="font-sans w-full text-sm leading-5 text-text outline-none bg-transparent"
            >
              <option value="">Select Semester</option>
              <option value="first">First Semester</option>
              <option value="second">Second Semester</option>
            </SelectOptions>
          </div>
        </div>

        {/* 2. Exam Start Date */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="startDate"
            className="text-xs font-semibold uppercase tracking-wide text-text/80"
          >
            Start Date
          </label>
          <input
            id="startDate"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full py-2 px-3 rounded-sm border border-border bg-white text-sm leading-5 text-text outline-none focus:border-accent"
          />
        </div>

        {/* 3. Total Exam Days */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="durationDays"
            className="text-xs font-semibold uppercase tracking-wide text-text/80"
          >
            Total Exam Days
          </label>
          <input
            id="durationDays"
            type="number"
            min="1"
            max="60"
            placeholder="e.g. 14"
            value={durationDays}
            onChange={(e) => setDurationDays(e.target.value)}
            className="w-full py-2 px-3 rounded-sm border border-border bg-white text-sm leading-5 text-text outline-none focus:border-accent"
          />
        </div>

        {/* 4. Action Button */}
        <button
          type="submit"
          disabled={isGenerating}
          className="w-full h-[38px] bg-accent hover:bg-accent/80 disabled:opacity-50 text-white font-semibold text-sm px-4 rounded-sm cursor-pointer transition-colors"
        >
          {isGenerating ? "Generating..." : "Generate Timetable"}
        </button>
      </div>
    </form>
  );
};
