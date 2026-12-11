import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { APP_LOCALE_CONFIG } from '../config/locale';
import { ToastProvider } from '../context/ToastContext';
import { useToast } from '../hooks/useToast';
import { PasswordInput } from '../components/ui/PasswordInput';
import { formatCurrency, formatEventDate, formatEventTime } from '../utils/formatters';

function ToastTester() {
  const { showToast } = useToast();
  return (
    <button
      type="button"
      onClick={() => showToast({ variant: 'success', message: 'Tickets reserved!' })}
    >
      Trigger Toast
    </button>
  );
}

describe('Central INR Locale Config, PasswordInput & Toast System', () => {
  it('uses centralized INR currency configuration and formats Indian currency accurately', () => {
    expect(APP_LOCALE_CONFIG.currency).toBe('INR');
    expect(APP_LOCALE_CONFIG.currencySymbol).toBe('₹');
    expect(APP_LOCALE_CONFIG.timeZone).toBe('Asia/Kolkata');

    expect(formatCurrency('1499.00')).toMatch(/₹\s?1,499\.00/);
    expect(formatCurrency('125000.5')).toMatch(/₹\s?1,25,000\.50/);
  });

  it('formats event date and time consistently using the configured timezone', () => {
    const iso = '2026-10-24T14:00:00.000Z'; // 7:30 PM IST
    expect(formatEventDate(iso)).toContain('2026');
    expect(formatEventTime(iso)).toMatch(/7:30\s?(pm|PM)/i);
  });

  it('toggles password visibility with accessible button state in PasswordInput', async () => {
    const user = userEvent.setup();
    render(<PasswordInput id="pwd" label="Password" placeholder="Enter password" />);

    const input = screen.getByLabelText(/^Password$/i);
    expect(input).toHaveAttribute('type', 'password');

    const toggleBtn = screen.getByRole('button', { name: /Show password/i });
    await user.click(toggleBtn);
    expect(input).toHaveAttribute('type', 'text');
    expect(screen.getByRole('button', { name: /Hide password/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('displays and dismisses global toast notifications via ToastProvider', async () => {
    const user = userEvent.setup();
    render(
      <ToastProvider>
        <ToastTester />
      </ToastProvider>,
    );

    await user.click(screen.getByRole('button', { name: /Trigger Toast/i }));
    expect(await screen.findByText('Tickets reserved!')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Dismiss notification/i }));
    expect(screen.queryByText('Tickets reserved!')).not.toBeInTheDocument();
  });
});
