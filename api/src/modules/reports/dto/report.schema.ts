import { z } from 'zod';

export const reportQuerySchema = z.object({
  period: z.enum(['this_month', 'last_month', 'last_3_months']).default('this_month'),
});
export type ReportPeriod = z.infer<typeof reportQuerySchema>['period'];
