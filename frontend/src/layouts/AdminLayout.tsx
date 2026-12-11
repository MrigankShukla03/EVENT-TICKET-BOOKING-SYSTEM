import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { getInitials } from '../utils/formatters';

export function AdminLayout({ title = 'Admin Console' }: { title?: string }) {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    showToast({ variant: 'info', message: 'You have been logged out.' });
    navigate('/login');
  };

  const sidebarLinkClass = ({ isActive }: { isActive: boolean }) =>
    isActive
      ? 'flex items-center gap-3 px-3 py-2.5 rounded bg-light-primary-container text-light-on-primary font-label text-label-lg shrink-0'
      : 'flex items-center gap-3 px-3 py-2.5 rounded text-light-on-primary-container hover:bg-light-primary-container font-label text-label-lg shrink-0 transition-colors duration-state-change';

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-light-surface text-light-on-surface">
      <aside className="lg:w-64 bg-light-primary text-light-on-primary lg:min-h-screen flex flex-col shrink-0">
        <div className="p-gutter-lg flex items-center justify-between border-b border-light-primary-container">
          <Link to="/admin" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded bg-light-secondary text-light-on-secondary flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                confirmation_number
              </span>
            </div>
            <div>
              <span className="font-headline text-headline-sm text-light-on-primary block leading-none">
                StagePass
              </span>
              <span className="font-label text-label-sm text-light-on-primary-container">
                Admin Console
              </span>
            </div>
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="lg:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-light-primary-container text-light-on-primary font-label text-label-sm"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              logout
            </span>
            <span>Log Out</span>
          </button>
        </div>

        <nav
          className="p-gutter-md flex flex-row lg:flex-col gap-1 overflow-x-auto"
          aria-label="Admin Navigation"
        >
          <NavLink to="/admin" end className={sidebarLinkClass}>
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              dashboard
            </span>
            <span>Dashboard</span>
          </NavLink>
          <NavLink to="/admin/events" end className={sidebarLinkClass}>
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              event
            </span>
            <span>Manage Events</span>
          </NavLink>
          <NavLink to="/admin/events/new" className={sidebarLinkClass}>
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              add_circle
            </span>
            <span>Add Event</span>
          </NavLink>
          <Link
            to="/admin#bookings-overview"
            className="flex items-center gap-3 px-3 py-2.5 rounded text-light-on-primary-container hover:bg-light-primary-container font-label text-label-lg shrink-0 transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              receipt_long
            </span>
            <span>Bookings Overview</span>
          </Link>
        </nav>

        <div className="mt-auto p-gutter-md border-t border-light-primary-container hidden lg:flex flex-col gap-2">
          <Link
            to="/events"
            className="flex items-center gap-2 px-3 py-2 rounded text-light-on-primary-container hover:bg-light-primary-container font-label text-label-md"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              open_in_new
            </span>
            <span>Customer Storefront</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-2 px-3 py-2 rounded text-light-on-primary-container hover:bg-light-primary-container font-label text-label-md text-left"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              logout
            </span>
            <span>Log Out</span>
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-light-surface-container-lowest border-b border-light-outline-variant px-gutter-md sm:px-gutter-xl h-16 flex items-center justify-between gap-4">
          <h1 className="font-headline text-headline-md text-light-on-surface truncate">{title}</h1>
          <div className="flex items-center gap-gutter-md">
            <Link
              to="/events"
              className="lg:hidden font-label text-label-md text-accent hover:underline"
            >
              Storefront
            </Link>
            <Link
              to="/admin/events/new"
              className="inline-flex items-center gap-1.5 px-gutter-md py-2 rounded bg-light-secondary text-light-on-secondary font-label text-label-md hover:opacity-95 transition-opacity"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                add
              </span>
              <span>Add Event</span>
            </Link>
            {user && (
              <div className="hidden sm:flex items-center gap-2">
                <span className="w-8 h-8 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center font-label text-label-sm">
                  {getInitials(user.name)}
                </span>
                <span className="font-label text-label-md text-light-on-surface">{user.name}</span>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-gutter-md sm:p-gutter-xl max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
