import { Prisma } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import { calculateTotalPrice, formatMoney, toMoneyDecimal } from '../../utils/money';

describe('Decimal-safe money utilities', () => {
  it('avoids IEEE-754 floating-point drift on 0.10 * 3', () => {
    const total = calculateTotalPrice('0.10', 3);
    expect(formatMoney(total)).toBe('0.30');
  });

  it('calculates exact total price for fractional ticket prices (19.99 * 3)', () => {
    const total = calculateTotalPrice(new Prisma.Decimal('19.99'), 3);
    expect(formatMoney(total)).toBe('59.97');
  });

  it('handles large ticket totals accurately without rounding errors', () => {
    const total = calculateTotalPrice('149.95', 12);
    expect(formatMoney(total)).toBe('1799.40');
  });

  it('handles zero-price free events cleanly', () => {
    const total = calculateTotalPrice('0', 5);
    expect(formatMoney(total)).toBe('0.00');
  });

  it('normalizes valid numeric and string inputs to 2-decimal Decimal instances', () => {
    expect(formatMoney(toMoneyDecimal(49))).toBe('49.00');
    expect(formatMoney(toMoneyDecimal('49.5'))).toBe('49.50');
  });

  it('rejects negative monetary amounts', () => {
    expect(() => toMoneyDecimal('-1.00')).toThrow(/non-negative/i);
  });

  it('rejects non-integer or non-positive quantities in calculateTotalPrice', () => {
    expect(() => calculateTotalPrice('10.00', 0)).toThrow(/whole number/i);
    expect(() => calculateTotalPrice('10.00', -2)).toThrow(/whole number/i);
    expect(() => calculateTotalPrice('10.00', 1.5)).toThrow(/whole number/i);
  });
});
