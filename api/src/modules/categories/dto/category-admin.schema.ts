import { z } from 'zod';

export const categoryGroups = ['Home services', 'Cleaning', 'Construction', 'Automotive', 'IT and digital', 'Beauty and care', 'Education', 'Events', 'Professional', 'Transportation'] as const;
export const categoryIcons = ['droplets', 'zap', 'airvent', 'sparkles', 'hammer', 'paintbrush', 'car', 'laptop', 'scissors', 'graduation', 'camera', 'briefcase', 'truck'] as const;

const name = z.string().trim().min(3, 'Name should be at least 3 letters.').max(60);

/** A new category starts hidden; show it once vendors join. */
export const categorySchema = z.object({
  name,
  group: z.enum(categoryGroups, 'Choose a group.'),
  icon: z.enum(categoryIcons).default('briefcase'),
  /** What a vendor in it is called: "Plumber". */
  trade: z.string().trim().max(40).optional(),
});
export type CategoryDto = z.infer<typeof categorySchema>;

export const categoryUpdateSchema = z
  .object({ name: name.optional(), group: z.enum(categoryGroups).optional(), trade: z.string().trim().max(40).optional(), shown: z.boolean().optional() })
  .refine((v) => Object.keys(v).length > 0, 'Nothing to change.');
export type CategoryUpdateDto = z.infer<typeof categoryUpdateSchema>;

export const categoryRequestSchema = z.object({
  state: z.enum(['done', 'declined'], 'Choose what happened.'),
});
export type CategoryRequestDto = z.infer<typeof categoryRequestSchema>;
