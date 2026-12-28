import { z } from 'zod';
import { rupees, slug, time } from '../../../common/schemas.js';
import { pointSchema } from '../../locations/dto/point.schema.js';

/** POST /bookings: a customer asks a vendor for a visit. */
export const createBookingSchema = z.object({
  vendor: slug,
  service: slug,
  date: z.iso.date('Choose a day.'),
  time,
  area: z.string().trim().min(1, 'Choose your area.').max(80),
  address: z.string().trim().min(5, 'Enter your house and street.').max(200),
  /** Where the visit is on the map (optional): the vendor sees it, with directions, once they accept. */
  location: pointSchema.nullable().optional(),
  details: z.string().trim().min(5, 'Describe the work in a few words.').max(600),
});
export type CreateBookingDto = z.infer<typeof createBookingSchema>;

/** The price agreed with the customer, in whole rupees. There are no fixed prices. */
export const priceSchema = z.object({
  amount: rupees,
});
export type PriceDto = z.infer<typeof priceSchema>;


/** Marking a job done: the cash the customer paid, and what the vendor spent on material (for their own records). */
export const cashSchema = z
  .object({
    cash: rupees,
    material: z.number().int('Enter the amount in rupees.').min(0).max(10_000_000).optional(),
  })
  .refine((v) => (v.material ?? 0) <= v.cash, { path: ['material'], message: 'Material cannot be more than the cash you received.' });
export type CashDto = z.infer<typeof cashSchema>;
