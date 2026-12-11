export function formatCurrency(amount: string | number): string {
  const numeric = typeof amount === 'number' ? amount : Number(amount);
  if (!Number.isFinite(numeric)) {
    return '$0.00';
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numeric);
}

/**
 * Computes unitPrice * quantity using integer cents to avoid JS float drift.
 */
export function calculateSubtotal(unitPrice: string | number, quantity: number): string {
  const cents = Math.round(Number(unitPrice) * 100);
  if (!Number.isFinite(cents) || !Number.isInteger(quantity) || quantity < 0) {
    return '0.00';
  }
  return ((cents * quantity) / 100).toFixed(2);
}

export function formatEventDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  const datePart = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
  const timePart = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(date);
  return `${datePart} · ${timePart}`;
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

export function toDateTimeLocalValue(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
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
  return {
    gradient: 'from-[#0E054A] via-[#3F008E] to-[#2563EB]',
    icon: 'confirmation_number',
  };
}
