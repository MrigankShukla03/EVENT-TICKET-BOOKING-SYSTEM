import { Navigate, Route, Routes } from 'react-router-dom';
import { AdminRoute, ProtectedRoute } from './components/routing/RouteGuards';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { AdminLayout } from './layouts/AdminLayout';
import { CustomerLayout } from './layouts/CustomerLayout';
import { BookingConfirmationPage } from './pages/BookingConfirmationPage';
import { BookingDetailsPage } from './pages/BookingDetailsPage';
import { EventDetailsPage } from './pages/EventDetailsPage';
import { EventsDashboardPage } from './pages/EventsDashboardPage';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { MyBookingsPage } from './pages/MyBookingsPage';
import { RegisterPage } from './pages/RegisterPage';
import { AddSeatsPage } from './pages/admin/AddSeatsPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { CreateEventPage } from './pages/admin/CreateEventPage';
import { EditEventPage } from './pages/admin/EditEventPage';
import { ManageEventsPage } from './pages/admin/ManageEventsPage';

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <Routes>
        {/* Customer & Public Routes */}
        <Route element={<CustomerLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/login" element={<LoginPage />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/events" element={<EventsDashboardPage />} />
            <Route path="/events/:id" element={<EventDetailsPage />} />
            <Route path="/bookings" element={<MyBookingsPage />} />
            <Route path="/bookings/:id" element={<BookingDetailsPage />} />
            <Route path="/bookings/:id/confirmation" element={<BookingConfirmationPage />} />
          </Route>
        </Route>

        {/* Admin Console Routes (Protected + ADMIN Role Required) */}
        <Route element={<AdminRoute />}>
          <Route element={<AdminLayout title="Admin Dashboard" />}>
            <Route path="/admin" element={<AdminDashboardPage />} />
          </Route>
          <Route element={<AdminLayout title="Manage Events" />}>
            <Route path="/admin/events" element={<ManageEventsPage />} />
          </Route>
          <Route element={<AdminLayout title="Create Event" />}>
            <Route path="/admin/events/new" element={<CreateEventPage />} />
          </Route>
          <Route element={<AdminLayout title="Edit Event" />}>
            <Route path="/admin/events/:id/edit" element={<EditEventPage />} />
          </Route>
          <Route element={<AdminLayout title="Add Seats to Event" />}>
            <Route path="/admin/events/:id/add-seats" element={<AddSeatsPage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </ToastProvider>
  );
}
