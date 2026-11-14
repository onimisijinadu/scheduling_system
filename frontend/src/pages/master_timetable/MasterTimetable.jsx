import { TimetableView } from './components/TabletableView';
import { TimetableHeader } from './components/TimetableHeader';

export const MasterTimeTable = () => {
  return (
    <div>
      <TimetableHeader />
      <div>
        <TimetableView />
      </div>
    </div>
  );
};
