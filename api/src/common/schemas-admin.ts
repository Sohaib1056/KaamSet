import { z } from 'zod';

/** Admin routes address users, requests and records by their id. */
export const uuidParam = z.uuid('Not found.');

/** A reason is required for anything that stops or hides someone's work; it is kept in the audit log. */
export const adminReasonSchema = z.object({
  reason: z.string().trim().min(5, 'Write the reason in a few words.').max(300),
});
export type AdminReasonDto = z.infer<typeof adminReasonSchema>;
