import { forwardRef, useState, type InputHTMLAttributes } from 'react';

interface PasswordInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  id: string;
  label: string;
  error?: string;
  helperText?: string;
}

export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(
  function PasswordInput({ id, label, error, helperText, className = '', ...rest }, ref) {
    const [visible, setVisible] = useState(false);

    return (
      <div>
        <label htmlFor={id} className="block font-label text-label-md text-light-on-surface mb-1.5">
          {label}
        </label>
        <div className="relative">
          <input
            ref={ref}
            id={id}
            type={visible ? 'text' : 'password'}
            aria-invalid={Boolean(error)}
            className={`w-full pr-11 rounded border-light-outline-variant bg-light-surface-container-lowest font-body text-body-md focus:border-accent focus:ring-accent ${className}`}
            {...rest}
          />
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
            aria-pressed={visible}
            className="absolute inset-y-0 right-0 px-3 flex items-center text-light-on-surface-variant hover:text-light-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-r"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              {visible ? 'visibility_off' : 'visibility'}
            </span>
          </button>
        </div>
        {error ? (
          <p className="mt-1 font-body text-body-sm text-light-error">{error}</p>
        ) : helperText ? (
          <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">{helperText}</p>
        ) : null}
      </div>
    );
  },
);
