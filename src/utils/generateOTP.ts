/**
 * Generates a numeric delivery OTP. This is the OTP the customer reads out to
 * the delivery agent (NOT the Firebase phone-auth OTP).
 */
export const generateOTP = (length: number = 4): string => {
  const min = Math.pow(10, length - 1);
  const max = Math.pow(10, length) - 1;
  return Math.floor(min + Math.random() * (max - min + 1)).toString();
};

/** Generates the canonical 4-digit delivery OTP used across the app. */
export const generateDeliveryOTP = (): string => generateOTP(4);
