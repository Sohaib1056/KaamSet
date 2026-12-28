import { z } from 'zod';

export const complaintOutcomes = [
  'Talked to both, problem solved',
  'Warned the professional',
  'Suspended the professional',
  'Warned the customer',
  'No action needed',
] as const;

export const complaintNoteSchema = z.object({
  text: z.string().trim().min(3, 'Write the note.').max(1000),
});
export type ComplaintNoteDto = z.infer<typeof complaintNoteSchema>;

/** The decision both sides are told. */
export const resolveSchema = z.object({
  outcome: z.enum(complaintOutcomes, 'Choose the decision.'),
  note: z.string().trim().min(10, 'Write what you found and decided.').max(1000),
});
export type ResolveDto = z.infer<typeof resolveSchema>;
