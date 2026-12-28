import { z } from 'zod';
import { fileKey, rupees, slug } from '../../../common/schemas.js';
import { areaName } from '../../locations/dto/area-name.schema.js';

/** POST /job-posts: a customer describes a job and professionals send offers. */
export const jobPostSchema = z.object({
  category: slug,
  /** From the list, or typed in: a new name becomes a new area of the customer's city. */
  area: areaName,
  title: z.string().trim().min(8, 'Write a title of at least 8 characters.').max(80),
  details: z.string().trim().min(20, 'Describe the work in at least 20 characters.').max(800),
  whenNeeded: z.string().trim().min(2, 'Choose when you need it.').max(40),
  budget: rupees.nullable(),
  photos: z.array(fileKey).max(6, 'Add up to 6 photos.'),
});
export type JobPostDto = z.infer<typeof jobPostSchema>;

/** A vendor's offer. The estimate is a rough guide; the price is agreed after seeing the work. */
export const offerSchema = z
  .object({
    message: z.string().trim().min(10, 'Write a short message to the customer.').max(500),
    estimateFrom: rupees.nullable(),
    estimateTo: rupees.nullable(),
    canStart: z.string().trim().min(2, 'Choose when you can start.').max(40),
  })
  .refine((o) => (o.estimateFrom === null) === (o.estimateTo === null), { message: 'Enter both ends of the estimate, or neither.', path: ['estimateTo'] })
  .refine((o) => o.estimateFrom === null || o.estimateTo! >= o.estimateFrom, { message: 'The top of the range must be at least the lowest price.', path: ['estimateTo'] });
export type OfferDto = z.infer<typeof offerSchema>;

export const offerIdSchema = z.uuid();
