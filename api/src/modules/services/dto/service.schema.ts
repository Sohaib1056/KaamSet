import { z } from 'zod';
import { fileKey, slug } from '../../../common/schemas.js';

export const MAX_SERVICE_PHOTOS = 6;

/** POST /vendor/services and PUT /vendor/services/:id. There is no price: it is agreed per job. */
export const serviceSchema = z.object({
  title: z.string().trim().min(8, 'Write a clear title of at least 8 characters.').max(80),
  category: slug,
  description: z.string().trim().min(60, 'Describe the work in at least 60 characters.').max(800),
  includes: z.array(z.string().trim().min(1).max(60)).max(10, 'Add at most 10 items.').default([]),
  workPlaces: z.array(z.enum(['home', 'shop', 'online'])).min(1, 'Choose where you do this work.'),
  duration: z.string().trim().min(2, 'Choose how long it usually takes.').max(40),
  priceLevel: z.enum(['budget', 'standard', 'premium']),
  photos: z.array(fileKey).min(1, 'Add at least one photo of your work.').max(MAX_SERVICE_PHOTOS, `Add at most ${MAX_SERVICE_PHOTOS} photos.`),
});
export type ServiceDto = z.infer<typeof serviceSchema>;

export const serviceIdSchema = z.uuid();
