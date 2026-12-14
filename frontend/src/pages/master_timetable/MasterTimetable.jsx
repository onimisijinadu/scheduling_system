import { useEffect } from 'react';

import { toast } from 'react-toastify';

import { API_ENDPOINTS } from '../../config/api';
import { usetimetable } from '../../context/useContext';
import { PostRequest } from '../../fetch/postRequest';
import { TimetablePicker } from './components/Picker';
import { TimetableView } from './components/TabletableView';
import { TimetableHeader } from './components/TimetableHeader';

export const MasterTimeTable = () => {
  const { timeTable, fetchError, timetableLoading, refreshData } =
    usetimetable();

  const {
    postData: generateEtb,
    isLoading: generating,
    error: errorGenerating,
  } = PostRequest(API_ENDPOINTS.GENERATE_TIMETABLE);

  const isLoading = timetableLoading || generating;

  useEffect(() => {
    const activeError = errorGenerating;

    if (activeError) {
      toast.error(activeError);
    }
  }, [errorGenerating, fetchError]);

  const handleGenerate = async (scheduleConfig) => {
    try {
      const response = await generateEtb("timetable", scheduleConfig);

      toast.success(
        response?.message || "Exam timetable generated successfully!",
      );

      // Warn if any courses couldn't fit within the chosen days/halls
      const unscheduled = response?.data?.unscheduled_courses || [];
      if (unscheduled.length > 0) {
        toast.warning(
          `${unscheduled.length} course(s) could not be scheduled. Try increasing total exam days.`,
        );
      }

      refreshData;
    } catch (error) {
      toast.error(error.message || "Failed to generate");
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }
  return (
    <div>
      <div className="flex flex-col gap-3">
        <TimetableHeader />
        <TimetablePicker
          onGenerate={handleGenerate}
          isGenerating={generating}
        />
      </div>
      <div>
        <TimetableView data={timeTable} isLoading={timetableLoading} />
      </div>
    </div>
  );
};
