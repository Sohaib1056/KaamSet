import { z } from 'zod';
import { mobile } from '../../../common/schemas.js';

export const contactTopics = ['General question', 'Problem with a booking', 'Vendor verification', 'Upgrade my plan'] as const;

/** POST /contact: the Contact Us form. */
export const contactSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name.').max(80),
  phone: mobile,
  topic: z.enum(contactTopics),
  message: z.string().trim().min(10, 'Tell us a little more.').max(2000),
});
export type ContactDto = z.infer<typeof contactSchema>;
