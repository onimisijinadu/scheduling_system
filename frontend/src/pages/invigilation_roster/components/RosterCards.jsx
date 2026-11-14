const schedule_roster_history = [
  {
    title: "Total Assigned Sessions",
    record: 64,
  },
  {
    title: "Active Invigilators",
    record: 42,
  },
  {
    title: "Workload Compliance",
    record: 96,
  },
  {
    title: "Unassigned/Certificate",
    record: 0,
  },
];

export const RosterCard = () => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 pt-4 overflow-hidden">
      {schedule_roster_history.map((item, idx) => {
        return (
          <div className="p-4 rounded-sm bg-bg border border-border flex flex-col gap-3">
            <p className="font-sans font-bold leading-4 tracking-tight text-sm text-bg-third">
              {item.title}
            </p>
            <p className="jetbrainsmono font-md text-3xl sm:text-6xl text-text leading-9 tracking-tight">
              {item.record || 0}
            </p>
          </div>
        );
      })}
      {/* <div className="p-4 rounded-sm bg-bg border border-border flex flex-col gap-3 w-full">
        <p className="font-sans font-bold leading-4 tracking-tight text-sm text-bg-third">
          Total Venues
        </p>
        <p className="jetbrainsmono font-md text-3xl sm:text-6xl text-text leading-9 tracking-tight">
          {stats.total_venues || 0}
        </p>
      </div>
      <div className="p-4 rounded-sm bg-bg border border-border flex flex-col gap-3">
        <p className="font-sans font-bold leading-4 tracking-tight text-sm text-bg-third">
          Assigned Invigilators
        </p>
        <p className="jetbrainsmono font-md text-3xl sm:text-6xl text-text leading-9 tracking-tight">
          {stats.assigned_invigilation || 0}
        </p>
      </div>
      <div className="p-4 rounded-sm bg-bg border border-border flex flex-col gap-3">
        <p className="font-sans font-bold leading-4 tracking-tight text-sm text-bg-third">
          Clash Count
        </p>
        <p className="jetbrainsmono font-md text-3xl sm:text-6xl text-text leading-9 tracking-tight">
          {stats.total_conflicts || 0}
        </p>
      </div> */}
    </div>
  );
};
