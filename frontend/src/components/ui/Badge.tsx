import type { ReactNode } from 'react';

type BadgeVariant =
  | 'category'
  | 'code'
  | 'success'
  | 'warning'
  | 'error'
  | 'neutral'
  | 'accent';

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  category: 'bg-light-secondary-container text-light-on-secondary-container font-label text-label-md',
  code: 'bg-light-surface-container text-light-on-surface-variant font-mono text-mono-sm',
  success: 'bg-success-container text-on-success-container font-label text-label-md',
  warning: 'bg-warning-container text-on-warning-container font-label text-label-md',
  error: 'bg-light-error-container text-light-on-error-container font-label text-label-md',
  neutral: 'bg-light-surface-container-high text-light-on-surface-variant font-label text-label-md',
  accent: 'bg-accent-container text-on-accent-container font-label text-label-md',
};

export function Badge({
  variant = 'neutral',
  children,
  className = '',
}: {
  variant?: BadgeVariant;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full ${VARIANT_CLASSES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
