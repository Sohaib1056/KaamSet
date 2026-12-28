import { z } from 'zod';

/** Approve a service, or send it back with what to change. */
export const serviceDecisionSchema = z.discriminatedUnion('decision', [
  z.object({ decision: z.literal('approve') }),
  z.object({ decision: z.literal('changes'), note: z.string().trim().min(10, 'Tell the vendor what to change.').max(400) }),
]);
export type ServiceDecisionDto = z.infer<typeof serviceDecisionSchema>;
