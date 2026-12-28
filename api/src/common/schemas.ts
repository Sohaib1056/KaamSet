import { z } from 'zod';

/** A Pakistani mobile number, stored as 03XXXXXXXXX. */
export const mobile = z
  .string()
  .transform((v) => v.replace(/[\s-]/g, ''))
  .pipe(z.string().regex(/^03\d{9}$/, 'Enter a mobile number like 0300 1234567.'));

/** A key returned by POST /files (or a photo already saved on the record). */
export const fileKey = z.string().trim().min(1).max(300);

export const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

/** 24-hour time, "09:00". */
export const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Choose a time.');

export const slug = z.string().trim().toLowerCase().regex(/^[a-z0-9-]{1,80}$/, 'Choose an option.');

/** Records shown to people by number (J-1042, Q-221, P-301) are addressed by it: /bookings/1042. */
export const publicNumber = z.coerce.number().int().positive().max(2_147_483_647);

/** Declining or cancelling always says why. */
export const reasonSchema = z.object({
  reason: z.string().trim().min(3, 'Write a short reason.').max(200),
});
export type ReasonDto = z.infer<typeof reasonSchema>;

/** An amount in whole rupees: a guide or an agreed price, never a fixed price. */
export const rupees = z.number().int('Enter the amount in rupees.').min(100, 'Enter an amount of at least PKR 100.').max(10_000_000);
