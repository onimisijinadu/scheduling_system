import { RosterCard } from './components/RosterCards';
import { RosterHeader } from './components/RosterHeader';
import { QuickActions } from './components/RosterQuickActions';
import { RosterTable } from './components/RosterTable';

export const InvigilationRoster = () => {
  return (
    <div>
      <RosterHeader />
      <RosterCard />
      <div>
        <QuickActions />
        <RosterTable />
      </div>
    </div>
  );
};
