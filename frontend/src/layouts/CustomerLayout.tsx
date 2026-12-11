import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { getInitials } from '../utils/formatters';

export function CustomerLayout() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    isActive
      ? 'font-label text-label-lg text-light-primary border-b-2 border-light-primary py-5'
      : 'font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface py-5 transition-colors duration-state-change';

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <header className="sticky top-0 z-30 bg-light-surface-container-lowest border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg lg:px-gutter-xl h-16 flex items-center justify-between gap-gutter-md">
          <Link
            to={isAuthenticated ? '/events' : '/'}
            className="flex items-center gap-2.5 shrink-0"
          >
            <div className="w-9 h-9 rounded bg-light-primary text-light-on-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                confirmation_number
              </span>
            </div>
            <span className="font-headline text-headline-sm text-light-primary">StagePass</span>
          </Link>

          {isAuthenticated && (
            <nav className="flex items-center gap-gutter-md sm:gap-gutter-lg" aria-label="Customer Navigation">
              <NavLink to="/events" className={navLinkClass}>
                Events
              </NavLink>
              <NavLink to="/bookings" className={navLinkClass}>
                My Bookings
              </NavLink>
              {isAdmin && (
                <NavLink to="/admin" className={navLinkClass}>
                  Admin
                </NavLink>
              )}
            </nav>
          )}

          <div className="flex items-center gap-gutter-sm">
            {isAuthenticated && user ? (
              <>
                <div className="hidden sm:flex items-center gap-2 px-2.5 py-1.5 rounded-full bg-light-surface-container-low border border-light-outline-variant">
                  <span className="w-6 h-6 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center font-label text-label-sm">
                    {getInitials(user.name)}
                  </span>
                  <span className="font-label text-label-md text-light-on-surface max-w-[140px] truncate">
                    {user.name}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-light-outline-variant text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low font-label text-label-md transition-colors duration-state-change"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    logout
                  </span>
                  <span className="hidden sm:inline">Log Out</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-3.5 py-2 rounded font-label text-label-lg text-light-primary hover:bg-light-surface-container-low transition-colors duration-state-change"
                >
                  Log In
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change"
                >
                  Create Account
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-light-outline-variant bg-light-surface-container-lowest py-gutter-lg mt-section">
        <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg lg:px-gutter-xl flex flex-col sm:flex-row items-center justify-between gap-2 text-light-on-surface-variant font-body text-body-sm">
          <p className="font-headline text-title-sm text-light-primary">StagePass</p>
          <p>Event Ticket Booking System · Live inventory &amp; atomic seat reservations</p>
        </div>
      </footer>
    </div>
  );
}
