import { z } from 'zod';

/** POST /bookings/:number/review: one review per finished booking. */
export const reviewSchema = z.object({
  rating: z.number().int().min(1, 'Choose 1 to 5 stars.').max(5, 'Choose 1 to 5 stars.'),
  text: z.string().trim().min(10, 'Write at least a few words about the work.').max(600),
});
export type ReviewDto = z.infer<typeof reviewSchema>;

/** The vendor's public answer under a review. */
export const replySchema = z.object({
  text: z.string().trim().min(2, 'Write a short reply.').max(600),
});
export type ReplyDto = z.infer<typeof replySchema>;

export const reportReasons = ['Not my customer', 'Rude or abusive words', 'Wrong facts about the job', 'Other'] as const;

/** A vendor asks the team to check a review. It stays up until the team decides. */
export const reportSchema = z.object({
  reason: z.enum(reportReasons, 'Choose a reason.'),
  note: z.string().trim().max(300).optional(),
});
export type ReportDto = z.infer<typeof reportSchema>;
