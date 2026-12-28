import { z } from 'zod';
import { mobile } from '../../../common/schemas.js';

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email('Enter a valid email address.').max(254));
const password = z.string().min(8, 'Use at least 8 characters.').max(128, 'Use at most 128 characters.');
const code = z.string().trim().regex(/^\d{6}$/, 'Enter the 6 digit code.');

export const registerSchema = z.object({
  role: z.enum(['customer', 'vendor']),
  name: z.string().trim().min(2, 'Enter your full name.').max(80),
  email,
  phone: mobile,
  password,
});
export type RegisterDto = z.infer<typeof registerSchema>;

/** No length rule at sign in: a password set under older rules must still work. */
export const signInSchema = z.object({ email, password: z.string().min(1, 'Enter your password.').max(128) });
export type SignInDto = z.infer<typeof signInSchema>;

export const resetRequestSchema = z.object({ email });
export const resetCheckSchema = z.object({ email, code });
export const resetSchema = z.object({ email, code, password });
export type ResetDto = z.infer<typeof resetSchema>;

export const changePasswordSchema = z.object({ current: z.string().min(1, 'Enter your current password.').max(128), password });
export type ChangePasswordDto = z.infer<typeof changePasswordSchema>;

/** POST /auth/phone: a new mobile number, with the current password. */
export const changePhoneSchema = z.object({ phone: mobile, current: z.string().min(1, 'Enter your current password.').max(128) });
export type ChangePhoneDto = z.infer<typeof changePhoneSchema>;
