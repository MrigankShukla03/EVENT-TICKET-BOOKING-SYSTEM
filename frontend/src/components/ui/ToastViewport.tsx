import type { ToastItem, ToastVariant } from '../../context/toastContextValue';

const TOAST_STYLES: Record<ToastVariant, { container: string; icon: string }> = {
  success: {
    container: 'bg-success text-on-success border-success',
    icon: 'check_circle',
  },
  error: {
    container: 'bg-light-error text-light-on-error border-light-error',
    icon: 'error',
  },
  warning: {
    container: 'bg-warning text-on-warning border-warning',
    icon: 'warning',
  },
  info: {
    container: 'bg-light-primary text-light-on-primary border-light-primary',
    icon: 'info',
  },
};

export function ToastViewport({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)]"
    >
      {toasts.map((toast) => {
        const style = TOAST_STYLES[toast.variant];
        return (
          <div
            key={toast.id}
            role={toast.variant === 'error' ? 'alert' : 'status'}
            className={`rounded-md border px-4 py-3 shadow-modal flex items-start gap-2.5 ${style.container}`}
          >
            <span className="material-symbols-outlined text-[20px] shrink-0 mt-0.5" aria-hidden="true">
              {style.icon}
            </span>
            <p className="font-body text-body-md flex-1">{toast.message}</p>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="p-0.5 rounded hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                close
              </span>
            </button>
          </div>
        );
      })}
    </div>
  );
}
