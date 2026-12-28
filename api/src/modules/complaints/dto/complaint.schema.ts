import { z } from 'zod';
import { publicNumber } from '../../../common/schemas.js';

/** What each side can report about a booking. */
export const customerReasons = ['Did not come', 'Came very late', 'Asked for more money than agreed', 'Poor or unfinished work', 'Rude or unsafe behaviour', 'Other'] as const;
export const vendorReasons = ['Customer was not there', 'Customer did not pay', 'Rude or unsafe behaviour', 'Other'] as const;

/** Reasons that put the complaint at the top of the team's list. */
export const urgentReasons: readonly string[] = ['Rude or unsafe behaviour'];

/** Reasons that hold the job's cash record as disputed until the team decides. */
export const disputeReasons: readonly string[] = ['Asked for more money than agreed', 'Customer did not pay'];

/** POST /complaints: a customer or vendor reports a problem with one of their bookings. */
export const complaintSchema = z.object({
  booking: publicNumber,
  reason: z.string().trim().min(1, 'Choose what went wrong.').max(80),
  text: z.string().trim().min(10, 'Tell us what happened in a few words.').max(1000),
});
export type ComplaintDto = z.infer<typeof complaintSchema>;
