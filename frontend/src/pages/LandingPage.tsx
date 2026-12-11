import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { EVENT_CATEGORIES, getCategoryAccent } from '../utils/formatters';

export function LandingPage() {
  const { isAuthenticated, isAdmin } = useAuth();

  return (
    <div className="bg-light-surface">
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-light-primary via-light-primary-container to-light-secondary text-light-on-primary">
        <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg lg:px-gutter-xl py-section lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
          <div className="lg:col-span-7 flex flex-col gap-gutter-md">
            <span className="inline-flex w-fit items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-light-on-primary-container font-label text-label-md">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                verified
              </span>
              Real-Time Seat Availability &amp; Instant Confirmation
            </span>

            <h1 className="font-display text-display-lg-mobile sm:text-display-lg text-white text-balance">
              Unforgettable live events, booked in seconds.
            </h1>

            <p className="font-body text-body-lg text-light-on-primary-container max-w-2xl">
              Discover concerts, conferences, theatre performances, workshops, and sports across top
              venues. Reserve seats with atomic inventory protection and manage your tickets in one
              place.
            </p>

            <div className="flex flex-wrap items-center gap-gutter-md pt-2">
              {isAuthenticated ? (
                <>
                  <Link
                    to="/events"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded bg-white text-light-primary font-label text-label-lg hover:bg-light-surface-container-low transition-colors"
                  >
                    <span>Browse Upcoming Events</span>
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      arrow_forward
                    </span>
                  </Link>
                  <Link
                    to={isAdmin ? '/admin' : '/bookings'}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded border border-white/30 text-white font-label text-label-lg hover:bg-white/10 transition-colors"
                  >
                    <span>{isAdmin ? 'Open Admin Console' : 'View My Bookings'}</span>
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded bg-white text-light-primary font-label text-label-lg hover:bg-light-surface-container-low transition-colors"
                  >
                    <span>Create Free Account</span>
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      arrow_forward
                    </span>
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded border border-white/30 text-white font-label text-label-lg hover:bg-white/10 transition-colors"
                  >
                    <span>Sign In to Explore Events</span>
                  </Link>
                </>
              )}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-white/10 border border-white/20 rounded-lg p-gutter-lg backdrop-blur-sm flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-md text-light-on-primary-container">
                  Why StagePass?
                </span>
                <span className="font-mono text-mono-sm text-white/80">LIVE INVENTORY</span>
              </div>
              <ul className="flex flex-col gap-3">
                {[
                  {
                    icon: 'bolt',
                    title: 'Zero Overselling Guarantee',
                    desc: 'PostgreSQL row-locked atomic transactions protect every seat reservation.',
                  },
                  {
                    icon: 'receipt_long',
                    title: 'Price Locked at Checkout',
                    desc: 'Your ticket price is preserved permanently in your booking record.',
                  },
                  {
                    icon: 'event_available',
                    title: 'Flexible Pre-Event Cancellations',
                    desc: 'Cancel anytime before event start and seats return immediately to inventory.',
                  },
                ].map((item) => (
                  <li key={item.title} className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded bg-white/15 flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        {item.icon}
                      </span>
                    </div>
                    <div>
                      <p className="font-title text-title-sm text-white">{item.title}</p>
                      <p className="font-body text-body-sm text-light-on-primary-container">
                        {item.desc}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Browse by Category */}
      <section className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg lg:px-gutter-xl py-section">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-gutter-lg">
          <div>
            <h2 className="font-headline text-headline-lg text-light-on-surface">
              Browse by Category
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Sign in to search and filter live upcoming events by venue, date, and price range.
            </p>
          </div>
          <Link
            to={isAuthenticated ? '/events' : '/login'}
            className="font-label text-label-lg text-accent hover:underline inline-flex items-center gap-1"
          >
            <span>Explore live catalog</span>
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              arrow_forward
            </span>
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-gutter-md">
          {EVENT_CATEGORIES.map((category) => {
            const accent = getCategoryAccent(category);
            return (
              <Link
                key={category}
                to={isAuthenticated ? `/events?category=${encodeURIComponent(category)}` : '/login'}
                className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md flex flex-col items-center text-center gap-2.5 shadow-card hover:border-light-secondary transition-colors"
              >
                <div
                  className={`w-11 h-11 rounded-full bg-gradient-to-br ${accent.gradient} text-white flex items-center justify-center`}
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    {accent.icon}
                  </span>
                </div>
                <span className="font-title text-title-sm text-light-on-surface">{category}</span>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
