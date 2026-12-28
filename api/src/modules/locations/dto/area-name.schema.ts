import { z } from 'zod';

/** An area typed by a vendor or customer: picked from the list, or a new name for their city. */
export const areaName = z
  .string()
  .trim()
  .min(2, 'Write the area name.')
  .max(60, 'Keep the area name under 60 characters.')
  .regex(/^[\p{L}\p{N}][\p{L}\p{N} .'-]*$/u, 'Use letters and numbers only in the area name.');
