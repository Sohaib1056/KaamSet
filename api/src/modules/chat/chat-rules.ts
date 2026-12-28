/** Bookings at these stages share phone numbers, so chat may too. */
export const acceptedStatuses = ['confirmed', 'in_progress', 'completed'] as const;

/**
 * Does the text carry a Pakistani phone number? Spaces, dashes, dots and brackets
 * between the digits are ignored, so "0300 123-4567" counts.
 */
export function hasPhoneNumber(text: string) {
  const digits = text.replace(/[\s\-.()]/g, '');
  return /(\+?92|0)3\d{9}/.test(digits) || /\d{10,}/.test(digits);
}
