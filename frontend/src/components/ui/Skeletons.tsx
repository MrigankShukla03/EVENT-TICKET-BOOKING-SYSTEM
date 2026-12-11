export function EventCardSkeletonGrid({ count = 6 }: { count?: number }) {
  return (
    <div
      className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg"
      role="status"
      aria-label="Loading events"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden shadow-card animate-pulse"
        >
          <div className="h-40 bg-light-surface-container-high" />
          <div className="p-gutter-md flex flex-col gap-3">
            <div className="h-5 w-3/4 rounded bg-light-surface-container-high" />
            <div className="h-4 w-1/2 rounded bg-light-surface-container" />
            <div className="h-4 w-2/3 rounded bg-light-surface-container" />
            <div className="pt-3 border-t border-light-outline-variant/60 flex items-center justify-between">
              <div className="h-6 w-20 rounded bg-light-surface-container-high" />
              <div className="flex gap-2">
                <div className="h-9 w-24 rounded bg-light-surface-container" />
                <div className="h-9 w-24 rounded bg-light-surface-container-high" />
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function BookingCardSkeletonList({ count = 3 }: { count?: number }) {
  return (
    <div className="flex flex-col gap-gutter-md" role="status" aria-label="Loading bookings">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg shadow-card animate-pulse flex flex-col sm:flex-row gap-gutter-md"
        >
          <div className="w-full sm:w-28 h-24 rounded bg-light-surface-container-high shrink-0" />
          <div className="flex-1 flex flex-col gap-2.5">
            <div className="h-4 w-40 rounded bg-light-surface-container-high" />
            <div className="h-5 w-2/3 rounded bg-light-surface-container-high" />
            <div className="h-4 w-1/2 rounded bg-light-surface-container" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div
      className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden shadow-card animate-pulse p-gutter-md flex flex-col gap-3"
      role="status"
      aria-label="Loading table data"
    >
      {Array.from({ length: rows }).map((_, idx) => (
        <div key={idx} className="h-11 rounded bg-light-surface-container" />
      ))}
    </div>
  );
}
