import { z } from 'zod';
import { mobile } from '../../../common/schemas.js';

const price = z.number().int('Enter whole rupees.').min(100, 'At least PKR 100.').max(100_000);

/** Site settings the owner can change. Prices are shown to vendors; payment still happens by hand. */
export const settingsSchema = z.object({
  contact: z.object({
    phone: mobile,
    whatsapp: mobile,
    email: z.email('Enter an email address.').max(120),
    address: z.string().trim().min(5, 'Enter the office address.').max(200),
  }),
  prices: z.object({ verified: price, featured: price, boost: price }),
  vendorSignupOpen: z.boolean(),
});
export type SettingsDto = z.infer<typeof settingsSchema>;

/** A new team member signs in with this email; they set their own password with "Forgot password". */
export const teamMemberSchema = z.object({
  name: z.string().trim().min(3, 'Enter the full name.').max(80),
  email: z.email('Enter an email address.').trim().toLowerCase().max(120),
  phone: mobile.optional(),
  role: z.enum(['owner', 'support', 'checks'], 'Choose a role.'),
});
export type TeamMemberDto = z.infer<typeof teamMemberSchema>;
