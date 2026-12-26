import { useEffect, useState } from 'react';

import { toast } from 'react-toastify';

import { API_ENDPOINTS } from '../../config/api';
import { usetimetable } from '../../context/useContext';
import { PostRequest } from '../../fetch/postRequest';
import { TimetablePicker } from './components/Picker';
import { TimetableView } from './components/TabletableView';
import { TimetableHeader } from './components/TimetableHeader';
import ViolationsDrawer from './components/ViolationsDrawer';

function readStoredList(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const MasterTimeTable = () => {
  const { timeTable, fetchError, timetableLoading, refreshData } =
    usetimetable();

  const [constraints, setConstraints] = useState(() => readStoredList('violations'));
  const [softWarnings, setSoftWarnings] = useState(() => readStoredList('warnings'));
  const [showViolationsDrawer, setShowViolationsDrawer] = useState(false);

  const {
    postData: generateEtb,
    isLoading: generating,
    error: errorGenerating,
  } = PostRequest(API_ENDPOINTS.GENERATE_TIMETABLE);

  const isLoading = timetableLoading || generating;
  const hasAuditItems = constraints.length > 0 || softWarnings.length > 0;

  useEffect(() => {
    if (errorGenerating) {
      toast.error(errorGenerating);
    }
  }, [errorGenerating]);

  useEffect(() => {
    if (fetchError) {
      toast.error(fetchError);
    }
  }, [fetchError]);

  const handleGenerate = async (scheduleConfig) => {
    try {
      const response = await generateEtb('timetable', scheduleConfig);

      const violations = Array.isArray(response?.data?.violations)
        ? response.data.violations
        : [];
      const warnings = Array.isArray(response?.data?.warnings)
        ? response.data.warnings
        : [];

      setConstraints(violations);
      setSoftWarnings(warnings);

      localStorage.removeItem('violations');
      localStorage.removeItem('warnings');


      localStorage.setItem('violations', JSON.stringify(violations));
      localStorage.setItem('warnings', JSON.stringify(warnings));

      toast.success(
        response?.message || 'Exam timetable generated successfully!',
      );

      const unscheduled = response?.data?.unscheduled_courses || [];
      if (unscheduled.length > 0) {
        toast.warning(
          `${unscheduled.length} course(s) could not be scheduled. Try increasing total exam days.`,
        );
      }

      await refreshData?.();
    } catch (error) {
      toast.error(error.message || 'Failed to generate');
    }
  };

  const handleShowViolationsDrawer = () => {
    if (hasAuditItems) {
      setShowViolationsDrawer(true);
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
        <TimetableHeader
          error={hasAuditItems}
          onClick={handleShowViolationsDrawer}
        />
        <TimetablePicker
          onGenerate={handleGenerate}
          isGenerating={generating}
        />
      </div>
      <div>
        <TimetableView data={timeTable} isLoading={timetableLoading} />
      </div>
      <ViolationsDrawer
        isOpen={showViolationsDrawer}
        onClose={() => setShowViolationsDrawer(false)}
        violations={constraints}
        warnings={softWarnings}
      />
    </div>
  );
};
