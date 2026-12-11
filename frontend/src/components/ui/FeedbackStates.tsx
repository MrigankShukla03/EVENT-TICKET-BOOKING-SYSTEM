import type { ReactNode } from 'react';

export function LoadingSpinner({ label = 'Loading...' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-section gap-3" role="status">
      <div className="w-9 h-9 rounded-full border-2 border-light-outline-variant border-t-light-primary animate-spin" />
      <p className="font-body text-body-md text-light-on-surface-variant">{label}</p>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl text-center flex flex-col items-center gap-3 shadow-card">
      <div className="w-12 h-12 rounded-full bg-light-secondary-container text-light-secondary flex items-center justify-center">
        <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
          {icon}
        </span>
      </div>
      <h2 className="font-headline text-headline-sm text-light-on-surface">{title}</h2>
      <p className="font-body text-body-md text-light-on-surface-variant max-w-md">{description}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
