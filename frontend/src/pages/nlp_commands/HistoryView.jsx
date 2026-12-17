import { useEffect } from 'react';

import { toast } from 'react-toastify';

import { API_ENDPOINTS } from '../../config/api';
import { useFetch } from '../../fetch/useFetch';

export const History = () => {
  const {
    data: adjustment,
    error: fetchEror,
    isLoading: loadingAdjustments,
  } = useFetch(API_ENDPOINTS.RECENT_ADJUSTMENT, "adjustments");

  useEffect(() => {
    const activeErorr = fetchEror;

    if (activeErorr) {
      toast.error(activeErorr);
    }
  }, [fetchEror]);

  if (loadingAdjustments) {
    return (
      <p className="w-full animate-pulse">Loading adjustments history...</p>
    );
  }

  if (!adjustment) {
    return <p className="w-full">Failed to load adjustments history.</p>;
  }

  if (adjustment.length === 0) {
    return <p className="w-full">No history.</p>;
  }
  return (
    <div className="w-full">
      <header className="pb-2">
        <p className="font-sans font-semibold text-base leading-6 text-text"></p>
      </header>
      <div className="w-full max-w-[calc(100vw-3rem)] mx-auto min-w-0 overflow-hidden rounded-lg border border-[#BDC8D1] bg-white">
        <div className="w-full overflow-x-auto [webkit-overflow-scrolling:touch]">
          <table className="table-auto bg-bg text-left gap-3 w-full">
            <thead className="bg-[#E5EEFF] text-sm font-semibold font-sans leading-4 tracking-wider">
              <tr>
                <th className="p-2">Timestamp</th>
                <th className="p-2">Entity</th>
                <th className="p-2">Action</th>
                <th className="p-2">Source</th>
              </tr>
            </thead>
            <tbody className="jetbrainsmono font-medium text-sm leading-4 text-text-h">
              {adjustment.map((item, index) => (
                <tr
                  key={item.id}
                  className={`${index === adjustment.length - 1 ? "" : "border-b border-b-border"}`}
                >
                  <td className="py-4 px-3">{item.occurred_at}</td>
                  <td className="py-4 px-3">{item.entity}</td>
                  <td className="py-4 px-3">{item.action}</td>
                  <td className="py-4 px-3">{item.source}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
