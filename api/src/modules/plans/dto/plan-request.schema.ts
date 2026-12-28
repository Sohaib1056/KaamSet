import { z } from 'zod';

/** POST /vendor/plan/requests. A boost names the live service to boost. */
export const planRequestSchema = z.discriminatedUnion('item', [
  z.object({ item: z.literal('verified') }),
  z.object({ item: z.literal('featured') }),
  z.object({ item: z.literal('boost'), serviceId: z.uuid('Choose a service to boost.') }),
]);
export type PlanRequestDto = z.infer<typeof planRequestSchema>;
