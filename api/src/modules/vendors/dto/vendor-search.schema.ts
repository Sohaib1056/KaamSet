import { z } from 'zod';
import { slug } from '../../../common/schemas.js';

/**
 * GET /vendors query. With lat and lng, only vendors within radiusKm: nearest first, or with
 * sort=best the Featured and Verified ones first, then the best rated, then the nearest.
 */
export const vendorSearchSchema = z
  .object({
    category: slug.optional(),
    city: z.string().trim().min(1).max(60).optional(),
    area: z.string().trim().min(1).max(80).optional(),
    lat: z.coerce.number().min(-90).max(90).optional(),
    lng: z.coerce.number().min(-180).max(180).optional(),
    radiusKm: z.coerce.number().min(1).max(100).default(25),
    sort: z.enum(['nearest', 'best']).default('nearest'),
    limit: z.coerce.number().int().min(1).max(200).default(100),
  })
  .refine((q) => (q.lat === undefined) === (q.lng === undefined), { message: 'Send lat and lng together.', path: ['lat'] });
export type VendorSearchDto = z.infer<typeof vendorSearchSchema>;

export const slugParamSchema = slug;
