import type { ReactNode } from 'react';

type AlertVariant = 'error' | 'success' | 'warning' | 'info';

const STYLES: Record<AlertVariant, { box: string; icon: string }> = {
  error: {
    box: 'bg-light-error-container text-light-on-error-container border-light-error/25',
    icon: 'error',
  },
  success: {
    box: 'bg-success-container text-on-success-container border-success/25',
    icon: 'check_circle',
  },
  warning: {
    box: 'bg-warning-container text-on-warning-container border-warning/25',
    icon: 'warning',
  },
  info: {
    box: 'bg-accent-container text-on-accent-container border-accent/25',
    icon: 'info',
  },
};

export function Alert({
  variant = 'info',
  title,
  children,
  className = '',
}: {
  variant?: AlertVariant;
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  const style = STYLES[variant];
  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={`rounded border p-gutter-md flex items-start gap-2.5 ${style.box} ${className}`}
    >
      <span className="material-symbols-outlined text-[20px] shrink-0 mt-0.5" aria-hidden="true">
        {style.icon}
      </span>
      <div className="min-w-0 flex-1">
        {title && <p className="font-title text-title-sm">{title}</p>}
        <div className="font-body text-body-md">{children}</div>
      </div>
    </div>
  );
}
