import { z } from 'zod';

export const hideReasons = [
  'Fake or paid review',
  'Has phone numbers or links',
  'Rude or abusive words',
  'Not a real customer of this vendor',
  'Wrong facts proven by the booking',
] as const;

/** Hiding a review always says why; the customer is told. */
export const hideSchema = z.object({
  reason: z.enum(hideReasons, 'Choose a reason.'),
  note: z.string().trim().max(300).optional(),
});
export type HideDto = z.infer<typeof hideSchema>;
