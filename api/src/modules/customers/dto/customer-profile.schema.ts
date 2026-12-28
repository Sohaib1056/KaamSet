import { z } from 'zod';
import { areaName } from '../../locations/dto/area-name.schema.js';
import { pointSchema } from '../../locations/dto/point.schema.js';

/** PUT /customer/profile: the customer's own details. Email and phone change only through support. */
export const customerProfileSchema = z.object({
  name: z.string().trim().min(3, 'Enter your full name.').max(80),
  /** Home area: from the list, or typed in (a new name becomes a new area of the city). Left out: unchanged. */
  area: areaName.nullable().optional(),
  /** Exact home on the map, private: finds professionals near home. Left out: unchanged; null: removed. */
  location: pointSchema.nullable().optional(),
  alerts: z.object({ booking: z.boolean(), chat: z.boolean(), offers: z.boolean() }),
});
export type CustomerProfileDto = z.infer<typeof customerProfileSchema>;
