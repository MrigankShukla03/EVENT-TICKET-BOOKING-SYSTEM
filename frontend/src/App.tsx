export function App() {
  return (
    <div className="min-h-screen bg-light-surface text-light-on-surface flex flex-col items-center justify-center p-gutter-lg">
      <div className="max-w-lg w-full bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl shadow-card text-center">
        <div className="w-12 h-12 rounded bg-light-primary text-light-on-primary flex items-center justify-center mx-auto mb-gutter-md">
          <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
            confirmation_number
          </span>
        </div>
        <h1 className="font-headline text-headline-lg text-light-primary mb-gutter-sm">
          StagePass
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant">
          Event Ticket Booking System — Frontend initialized with StagePass Design System tokens.
        </p>
      </div>
    </div>
  );
}
