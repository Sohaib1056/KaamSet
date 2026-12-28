import { z } from 'zod';
import { publicNumber, slug } from '../../../common/schemas.js';

/**
 * Opens (or finds) the chat between a customer and a vendor.
 * A customer names the vendor; a vendor names the booking or quote request the customer sent.
 */
export const openChatSchema = z
  .object({ vendor: slug.optional(), booking: publicNumber.optional(), quote: publicNumber.optional() })
  .refine((v) => [v.vendor, v.booking, v.quote].filter((x) => x !== undefined).length === 1, 'Name one professional, booking or quote request.');
export type OpenChatDto = z.infer<typeof openChatSchema>;

export const messageSchema = z.object({
  text: z.string().trim().min(1, 'Write a message.').max(1000, 'Keep a message under 1,000 letters.'),
});
export type MessageDto = z.infer<typeof messageSchema>;

/** Older messages: the time of the oldest one already shown. */
export const olderSchema = z.object({ before: z.iso.datetime({ offset: true }).optional() });
export type OlderDto = z.infer<typeof olderSchema>;
