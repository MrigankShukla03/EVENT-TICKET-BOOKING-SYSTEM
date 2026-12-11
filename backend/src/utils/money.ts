import { Prisma } from '@prisma/client';

export type MoneyInput = Prisma.Decimal | string | number;

/**
 * Converts a numeric or string price into a validated non-negative Prisma.Decimal
 * rounded to 2 decimal places (currency minor units).
 */
export function toMoneyDecimal(value: MoneyInput): Prisma.Decimal {
  const decimal = value instanceof Prisma.Decimal ? value : new Prisma.Decimal(value);

  if (!decimal.isFinite() || decimal.isNaN()) {
    throw new Error('Monetary amount must be a finite number');
  }

  if (decimal.isNegative()) {
    throw new Error('Monetary amount must be non-negative');
  }

  return decimal.toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
}

/**
 * Multiplies a unit ticket price by a whole-number ticket count without
 * IEEE-754 floating-point drift.
 */
export function calculateTotalPrice(unitPrice: MoneyInput, tickets: number): Prisma.Decimal {
  if (!Number.isInteger(tickets) || tickets < 1) {
    throw new Error('Ticket count must be a whole number of at least 1');
  }

  const price = toMoneyDecimal(unitPrice);
  return price.mul(tickets).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
}

/**
 * Serializes a Decimal amount to a canonical 2-decimal string (e.g. "49.00").
 */
export function formatMoney(value: MoneyInput): string {
  return toMoneyDecimal(value).toFixed(2);
}
