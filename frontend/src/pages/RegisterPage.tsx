import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Alert } from '../components/ui/Alert';
import { useAuth } from '../hooks/useAuth';
import { extractApiErrorMessage } from '../services/apiClient';

const registerFormSchema = z
  .object({
    name: z.string().trim().min(2, 'Full name must be at least 2 characters'),
    email: z.string().trim().email('Please enter a valid email address'),
    password: z.string().min(8, 'Password must be at least 8 characters long'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type RegisterFormValues = z.infer<typeof registerFormSchema>;

export function RegisterPage() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerFormSchema),
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError(null);
    try {
      await registerUser(values.name, values.email, values.password);
      navigate('/events', { replace: true });
    } catch (error) {
      setServerError(extractApiErrorMessage(error, 'Unable to create your account.'));
    }
  };

  return (
    <div className="min-h-[calc(100vh-140px)] flex items-center justify-center px-gutter-md py-section">
      <div className="w-full max-w-md bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl shadow-card">
        <div className="flex flex-col gap-1.5 mb-gutter-lg">
          <div className="w-10 h-10 rounded bg-light-secondary-container text-light-secondary flex items-center justify-center mb-1">
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              person_add
            </span>
          </div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">
            Create your account
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Join StagePass to browse upcoming events and book tickets instantly.
          </p>
        </div>

        {serverError && (
          <Alert variant="error" className="mb-gutter-md">
            {serverError}
          </Alert>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-gutter-md" noValidate>
          <div>
            <label
              htmlFor="register-name"
              className="block font-label text-label-md text-light-on-surface mb-1.5"
            >
              Full name
            </label>
            <input
              id="register-name"
              type="text"
              autoComplete="name"
              placeholder="Aarav Sharma"
              {...register('name')}
              className="w-full rounded border-light-outline-variant bg-light-surface-container-lowest font-body text-body-md focus:border-accent focus:ring-accent"
            />
            {errors.name && (
              <p className="mt-1 font-body text-body-sm text-light-error">{errors.name.message}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="register-email"
              className="block font-label text-label-md text-light-on-surface mb-1.5"
            >
              Email address
            </label>
            <input
              id="register-email"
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
              htmlFor="register-password"
              className="block font-label text-label-md text-light-on-surface mb-1.5"
            >
              Password
            </label>
            <input
              id="register-password"
              type="password"
              autoComplete="new-password"
              placeholder="Minimum 8 characters"
              {...register('password')}
              className="w-full rounded border-light-outline-variant bg-light-surface-container-lowest font-body text-body-md focus:border-accent focus:ring-accent"
            />
            {errors.password ? (
              <p className="mt-1 font-body text-body-sm text-light-error">
                {errors.password.message}
              </p>
            ) : (
              <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">
                Must be at least 8 characters long.
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="register-confirm-password"
              className="block font-label text-label-md text-light-on-surface mb-1.5"
            >
              Confirm password
            </label>
            <input
              id="register-confirm-password"
              type="password"
              autoComplete="new-password"
              placeholder="Re-enter your password"
              {...register('confirmPassword')}
              className="w-full rounded border-light-outline-variant bg-light-surface-container-lowest font-body text-body-md focus:border-accent focus:ring-accent"
            />
            {errors.confirmPassword && (
              <p className="mt-1 font-body text-body-sm text-light-error">
                {errors.confirmPassword.message}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-2 w-full py-2.5 px-4 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container disabled:opacity-60 transition-colors"
          >
            {isSubmitting ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-gutter-lg text-center font-body text-body-md text-light-on-surface-variant">
          Already have an account?{' '}
          <Link to="/login" className="font-label text-accent hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
