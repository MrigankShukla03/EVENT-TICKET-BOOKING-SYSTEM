/**
 * Central currency, locale, and timezone configuration for StagePass.
 * Never hardcode currency symbols or timezone offsets directly inside UI components.
 */
export const APP_LOCALE_CONFIG = {
  locale: import.meta.env.VITE_APP_LOCALE || 'en-IN',
  currency: import.meta.env.VITE_APP_CURRENCY || 'INR',
  currencySymbol: import.meta.env.VITE_APP_CURRENCY_SYMBOL || '₹',
  timeZone: import.meta.env.VITE_APP_TIMEZONE || 'Asia/Kolkata',
  timeZoneLabel: import.meta.env.VITE_APP_TIMEZONE_LABEL || 'IST',
} as const;
