import { z } from 'zod';
import { slug } from '../../../common/schemas.js';

/** GET /vendor/analytics?days=7 */
export const analyticsQuerySchema = z.object({
  days: z.coerce.number().pipe(z.union([z.literal(7), z.literal(30)])).default(7),
});
export type AnalyticsQuery = z.infer<typeof analyticsQuerySchema>;

export const viewSources = ['search', 'category', 'home', 'offer', 'direct'] as const;

/** POST /vendors/:slug/views: the website notes each profile or service page view once. */
export const profileViewSchema = z.object({
  source: z.enum(viewSources).catch('direct'),
  service: slug.optional(),
});
export type ProfileViewDto = z.infer<typeof profileViewSchema>;
