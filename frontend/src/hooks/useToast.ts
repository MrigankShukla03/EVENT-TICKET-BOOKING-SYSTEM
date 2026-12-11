import { useContext } from 'react';
import { ToastContext, type ToastContextValue } from '../context/toastContextValue';

const FALLBACK_TOAST: ToastContextValue = {
  toasts: [],
  showToast: () => {},
  dismissToast: () => {},
};

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  return ctx ?? FALLBACK_TOAST;
}
