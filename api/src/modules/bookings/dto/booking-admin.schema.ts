import { z } from 'zod';

export const remindSchema = z.object({
  about: z.enum(['reply', 'cash'], 'Choose what to remind about.'),
});
export type RemindDto = z.infer<typeof remindSchema>;
