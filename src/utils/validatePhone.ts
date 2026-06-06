/**
 * Indian phone-number helpers. The app works with bare 10-digit numbers in the
 * UI and the +91 prefixed E.164 form when talking to Firebase.
 */

const TEN_DIGIT = /^[6-9]\d{9}$/;

/** True when `value` is a valid 10-digit Indian mobile number. */
export const isValidIndianPhone = (value: string): boolean =>
  TEN_DIGIT.test(value.trim());

/** Strips spaces, dashes and a leading +91/91/0 to the bare 10 digits. */
export const normalizePhone = (value: string): string => {
  const digits = value.replace(/[^\d]/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits.slice(-10);
};

/** Returns the E.164 form (+91XXXXXXXXXX) for Firebase auth. */
export const toE164 = (value: string): string => `+91${normalizePhone(value)}`;

/** Validation result for use in form fields. */
export const validatePhoneInput = (
  value: string,
): { valid: boolean; error?: string } => {
  const normalized = normalizePhone(value);
  if (!normalized) return { valid: false, error: 'Phone number is required' };
  if (normalized.length !== 10)
    return { valid: false, error: 'Enter a 10-digit mobile number' };
  if (!isValidIndianPhone(normalized))
    return { valid: false, error: 'Enter a valid Indian mobile number' };
  return { valid: true };
};
