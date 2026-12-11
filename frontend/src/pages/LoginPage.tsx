import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Alert } from '../components/ui/Alert';
import { useAuth } from '../hooks/useAuth';
import { extractApiErrorMessage } from '../services/apiClient';

const loginFormSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormValues = z.infer<typeof loginFormSchema>;

export function LoginPage() {
  const { login, sessionNotice, clearSessionNotice } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState<string | null>(null);

  const from = (location.state as { from?: string } | null)?.from;

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    clearSessionNotice();
    try {
      const user = await login(values.email, values.password);
      if (from && from !== '/login' && from !== '/register') {
        navigate(from, { replace: true });
      } else {
        navigate(user.role === 'ADMIN' ? '/admin' : '/events', { replace: true });
      }
    } catch (error) {
      setServerError(extractApiErrorMessage(error, 'Invalid email or password.'));
    }
  };

  return (
    <div className="min-h-[calc(100vh-140px)] flex items-center justify-center px-gutter-md py-section">
      <div className="w-full max-w-md bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl shadow-card">
        <div className="flex flex-col gap-1.5 mb-gutter-lg">
          <div className="w-10 h-10 rounded bg-light-primary text-light-on-primary flex items-center justify-center mb-1">
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              confirmation_number
            </span>
          </div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">Welcome back</h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Sign in to discover upcoming events, book tickets, and manage your reservations.
          </p>
        </div>

        {sessionNotice && (
          <Alert variant="warning" className="mb-gutter-md">
            {sessionNotice}
          </Alert>
        )}

        {serverError && (
          <Alert variant="error" className="mb-gutter-md">
            {serverError}
          </Alert>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-gutter-md" noValidate>
          <div>
            <label
              htmlFor="login-email"
              className="block font-label text-label-md text-light-on-surface mb-1.5"
            >
              Email address
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              {...register('email')}
              className="w-full rounded border-light-outline-variant bg-light-surface-container-lowest font-body text-body-md focus:border-accent focus:ring-accent"
            />
            {errors.email && (
              <p className="mt-1 font-body text-body-sm text-light-error">{errors.email.message}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block font-label text-label-md text-light-on-surface mb-1.5"
            >
              Password
            </label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              {...register('password')}
              className="w-full rounded border-light-outline-variant bg-light-surface-container-lowest font-body text-body-md focus:border-accent focus:ring-accent"
            />
            {errors.password && (
              <p className="mt-1 font-body text-body-sm text-light-error">
                {errors.password.message}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-2 w-full py-2.5 px-4 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container disabled:opacity-60 transition-colors"
          >
            {isSubmitting ? 'Signing in...' : 'Log In'}
          </button>
        </form>

        <p className="mt-gutter-lg text-center font-body text-body-md text-light-on-surface-variant">
          New to StagePass?{' '}
          <Link to="/register" className="font-label text-accent hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
