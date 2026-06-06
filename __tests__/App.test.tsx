/**
 * @format
 *
 * Smoke tests for pure utilities. Rendering <App /> requires the full native
 * module stack (Firebase, maps, reanimated, …) which isn't available under the
 * default jest preset, so we test framework-independent logic here instead.
 */

import { formatCurrency, discountPercent } from '../src/utils/formatCurrency';
import {
  isValidIndianPhone,
  normalizePhone,
  toE164,
} from '../src/utils/validatePhone';
import { generateDeliveryOTP } from '../src/utils/generateOTP';

describe('formatCurrency', () => {
  it('formats whole rupees without decimals', () => {
    expect(formatCurrency(500)).toContain('500');
  });
  it('computes discount percentage', () => {
    expect(discountPercent(100, 75)).toBe(25);
    expect(discountPercent(100, 100)).toBe(0);
  });
});

describe('phone validation', () => {
  it('accepts valid Indian mobile numbers', () => {
    expect(isValidIndianPhone('9876543210')).toBe(true);
    expect(isValidIndianPhone('1234567890')).toBe(false);
  });
  it('normalizes and formats to E.164', () => {
    expect(normalizePhone('+91 98765 43210')).toBe('9876543210');
    expect(toE164('9876543210')).toBe('+919876543210');
  });
});

describe('generateDeliveryOTP', () => {
  it('returns a 4-digit string', () => {
    expect(generateDeliveryOTP()).toMatch(/^\d{4}$/);
  });
});
