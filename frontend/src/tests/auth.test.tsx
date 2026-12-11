import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { LoginPage } from '../pages/LoginPage';
import { RegisterPage } from '../pages/RegisterPage';
import { authApi } from '../services/authApi';

vi.mock('../services/authApi', () => ({
  authApi: {
    register: vi.fn(),
    login: vi.fn(),
    me: vi.fn(),
  },
}));

describe('Auth forms (Registration & Login)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('validates registration password mismatch and submits valid registration', async () => {
    const user = userEvent.setup();
    vi.mocked(authApi.register).mockResolvedValueOnce({
      token: 'fake-jwt',
      user: {
        id: 'u-1',
        name: 'Aarav Sharma',
        email: 'aarav@example.com',
        role: 'USER',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    });

    render(
      <MemoryRouter initialEntries={['/register']}>
        <AuthProvider>
          <Routes>
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/events" element={<h1>Events Destination</h1>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText(/^Full name$/i), 'Aarav Sharma');
    await user.type(screen.getByLabelText(/^Email address$/i), 'aarav@example.com');
    await user.type(screen.getByLabelText(/^Password$/i), 'StrongPass1');
    await user.type(screen.getByLabelText(/^Confirm password$/i), 'MismatchPass1');
    await user.click(screen.getByRole('button', { name: /Create Account/i }));

    expect(await screen.findByText(/Passwords do not match/i)).toBeInTheDocument();
    expect(authApi.register).not.toHaveBeenCalled();

    await user.clear(screen.getByLabelText(/^Confirm password$/i));
    await user.type(screen.getByLabelText(/^Confirm password$/i), 'StrongPass1');
    await user.click(screen.getByRole('button', { name: /Create Account/i }));

    await waitFor(() => {
      expect(authApi.register).toHaveBeenCalledWith({
        name: 'Aarav Sharma',
        email: 'aarav@example.com',
        password: 'StrongPass1',
      });
    });
    expect(await screen.findByRole('heading', { name: /Events Destination/i })).toBeInTheDocument();
  });

  it('logs in user and redirects to /events on success', async () => {
    const user = userEvent.setup();
    vi.mocked(authApi.login).mockResolvedValueOnce({
      token: 'jwt-login',
      user: {
        id: 'u-2',
        name: 'Priya Patel',
        email: 'priya@example.com',
        role: 'USER',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    });

    render(
      <MemoryRouter initialEntries={['/login']}>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/events" element={<h1>Logged In Events</h1>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText(/^Email address$/i), 'priya@example.com');
    await user.type(screen.getByLabelText(/^Password$/i), 'Password123!');
    await user.click(screen.getByRole('button', { name: /Log In/i }));

    await waitFor(() => {
      expect(authApi.login).toHaveBeenCalledWith({
        email: 'priya@example.com',
        password: 'Password123!',
      });
    });
    expect(await screen.findByRole('heading', { name: /Logged In Events/i })).toBeInTheDocument();
  });
});
