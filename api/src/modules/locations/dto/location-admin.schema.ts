import { z } from 'zod';
import { pointSchema } from './point.schema.js';

const placeName = z.string().trim().min(3, 'Name should be at least 3 letters.').max(60);

export const cityNameSchema = z.object({ name: placeName });
export type CityNameDto = z.infer<typeof cityNameSchema>;

/** PATCH /admin/cities/:id: rename it, change its state, or both. */
export const cityStateSchema = z
  .object({ name: placeName.optional(), state: z.enum(['live', 'coming_soon', 'paused'], 'Choose a state.').optional() })
  .refine((v) => Object.keys(v).length > 0, 'Nothing to change.');
export type CityStateDto = z.infer<typeof cityStateSchema>;

/** A new area, with its centre on the map when known (used for "near me" and job distances). */
export const areaCreateSchema = z.object({ name: placeName, centre: pointSchema.optional() });
export type AreaCreateDto = z.infer<typeof areaCreateSchema>;

export const areaUpdateSchema = z
  .object({ name: placeName.optional(), hidden: z.boolean().optional(), centre: pointSchema.optional() })
  .refine((v) => Object.keys(v).length > 0, 'Nothing to change.');
export type AreaUpdateDto = z.infer<typeof areaUpdateSchema>;
