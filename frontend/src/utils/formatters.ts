import { APP_LOCALE_CONFIG } from '../config/locale';

export function formatCurrency(amount: string | number): string {
  const numeric = typeof amount === 'number' ? amount : Number(amount);
  const safeValue = Number.isFinite(numeric) ? numeric : 0;
  return new Intl.NumberFormat(APP_LOCALE_CONFIG.locale, {
    style: 'currency',
    currency: APP_LOCALE_CONFIG.currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safeValue);
}

/**
 * Computes unitPrice * quantity using integer minor units (paise) to avoid JS float drift.
 */
export function calculateSubtotal(unitPrice: string | number, quantity: number): string {
  const minorUnits = Math.round(Number(unitPrice) * 100);
  if (!Number.isFinite(minorUnits) || !Number.isInteger(quantity) || quantity < 0) {
    return '0.00';
  }
  return ((minorUnits * quantity) / 100).toFixed(2);
}

export function formatEventDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  return new Intl.DateTimeFormat(APP_LOCALE_CONFIG.locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: APP_LOCALE_CONFIG.timeZone,
  }).format(date);
}

export function formatEventTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const timeStr = new Intl.DateTimeFormat(APP_LOCALE_CONFIG.locale, {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: APP_LOCALE_CONFIG.timeZone,
  }).format(date);
  return `${timeStr} ${APP_LOCALE_CONFIG.timeZoneLabel}`;
}

export function formatEventDateTime(isoString: string): string {
  const datePart = formatEventDate(isoString);
  const timePart = formatEventTime(isoString);
  return timePart ? `${datePart} · ${timePart}` : datePart;
}

export function formatBookingReference(bookingId: string): string {
  const compact = bookingId.replace(/-/g, '').slice(0, 8).toUpperCase();
  return `BK-${compact}`;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SP';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function isEventStarted(dateTimeIso: string): boolean {
  return new Date(dateTimeIso).getTime() <= Date.now();
}

export function isEventSoldOut(seatsAvailable: number): boolean {
  return seatsAvailable <= 0;
}

export function isEventLowCapacity(seatsAvailable: number): boolean {
  return seatsAvailable > 0 && seatsAvailable <= 20;
}

/**
 * Splits an ISO timestamp into YYYY-MM-DD and HH:MM in the configured application timezone
 * for separate Date and Time form inputs.
 */
export function splitIsoToDateAndTime(isoString: string): { date: string; time: string } {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return { date: '', time: '' };
  }
  const parts = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: APP_LOCALE_CONFIG.timeZone,
  }).formatToParts(date);

  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return {
    date: `${map.year}-${map.month}-${map.day}`,
    time: `${map.hour}:${map.minute}`,
  };
}

/**
 * Combines YYYY-MM-DD and HH:MM local form inputs into a canonical ISO-8601 timestamp.
 */
export function combineDateAndTimeToIso(dateStr: string, timeStr: string): string {
  const combined = new Date(`${dateStr}T${timeStr}`);
  return combined.toISOString();
}

export const EVENT_CATEGORIES = [
  'Concert',
  'Conference',
  'Sports',
  'Theatre',
  'Workshop',
  'Comedy',
] as const;

export function getCategoryAccent(category: string): {
  gradient: string;
  icon: string;
} {
  const key = category.trim().toLowerCase();
  if (key.includes('concert') || key.includes('music')) {
    return {
      gradient: 'from-[#0E054A] via-[#241F5E] to-[#712AE2]',
      icon: 'music_note',
    };
  }
  if (key.includes('conference') || key.includes('tech')) {
    return {
      gradient: 'from-[#0E054A] via-[#003EA8] to-[#2563EB]',
      icon: 'hub',
    };
  }
  if (key.includes('sport')) {
    return {
      gradient: 'from-[#14532D] via-[#0E054A] to-[#2563EB]',
      icon: 'stadium',
    };
  }
  if (key.includes('theatre') || key.includes('theater')) {
    return {
      gradient: 'from-[#3F008E] via-[#241F5E] to-[#712AE2]',
      icon: 'theater_comedy',
    };
  }
  if (key.includes('workshop')) {
    return {
      gradient: 'from-[#241F5E] via-[#003EA8] to-[#712AE2]',
      icon: 'architecture',
    };
  }
  if (key.includes('comedy')) {
    return {
      gradient: 'from-[#4C1D95] via-[#712AE2] to-[#2563EB]',
      icon: 'mic',
    };
  }
  return {
    gradient: 'from-[#0E054A] via-[#3F008E] to-[#2563EB]',
    icon: 'confirmation_number',
  };
}
