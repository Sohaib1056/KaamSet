import { z } from 'zod';
import { fileKey, rupees, slug } from '../../../common/schemas.js';

/** POST /quotes: a customer asks one vendor for a rough price before booking. */
export const quoteRequestSchema = z.object({
  vendor: slug,
  service: slug.nullable(),
  area: z.string().trim().min(1, 'Choose your area.').max(80),
  whenNeeded: z.string().trim().min(2, 'Choose when you need it.').max(40),
  details: z.string().trim().min(20, 'Describe the work in at least 20 characters.').max(800),
  photos: z.array(fileKey).max(4, 'Add up to 4 photos.'),
});
export type QuoteRequestDto = z.infer<typeof quoteRequestSchema>;

/** The vendor's answer: a price range as a guide, and whether they must see the work first. */
export const quoteReplySchema = z
  .object({
    from: rupees,
    to: rupees,
    message: z.string().trim().min(10, 'Write a short message to the customer.').max(500),
    needsVisit: z.boolean(),
  })
  .refine((r) => r.to >= r.from, { message: 'The top of the range must be at least the lowest price.', path: ['to'] });
export type QuoteReplyDto = z.infer<typeof quoteReplySchema>;
