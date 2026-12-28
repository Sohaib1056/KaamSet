import { z } from 'zod';
import { rupees } from '../../../common/schemas.js';

/** Moves a vendor's plan or boost request along: called, turned down, or turned on after payment. */
export const requestStateSchema = z.object({
  state: z.enum(['contacted', 'declined', 'done'], 'Choose what happened.'),
});
export type RequestStateDto = z.infer<typeof requestStateSchema>;

/** A fee a vendor paid our team, by hand. KaamSet never takes money online. */
export const paymentSchema = z
  .object({
    vendorId: z.uuid('Choose the vendor.'),
    item: z.enum(['verified', 'featured', 'boost'], 'Choose what they paid for.'),
    amount: rupees,
    method: z.enum(['cash_at_office', 'jazzcash', 'easypaisa', 'bank_transfer'], 'Choose how they paid.'),
    transactionId: z.string().trim().max(80).optional(),
  })
  .refine((p) => p.method === 'cash_at_office' || (p.transactionId?.length ?? 0) >= 4, {
    path: ['transactionId'],
    message: 'Enter the transaction ID from the receipt.',
  });
export type PaymentDto = z.infer<typeof paymentSchema>;
