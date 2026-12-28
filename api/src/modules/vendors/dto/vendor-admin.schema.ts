import { z } from 'zod';

export const setPlanSchema = z.object({
  plan: z.enum(['basic', 'verified', 'featured'], 'Choose a plan.'),
});
export type SetPlanDto = z.infer<typeof setPlanSchema>;
