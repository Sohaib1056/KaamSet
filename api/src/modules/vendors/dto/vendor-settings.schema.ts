import { z } from 'zod';

/**
 * When a paused vendor is turned back on by itself. "manual": they turn it on themselves;
 * "keep": leave the date already set (saving other settings must not move it).
 */
export const backOnChoices = ['tomorrow', '3days', 'week', 'manual', 'keep'] as const;

/** PUT /vendor/settings: the vendor portal's Settings page. */
export const vendorSettingsSchema = z.object({
  takingWork: z.boolean(),
  /** Read only when takingWork is false. */
  backOn: z.enum(backOnChoices).default('manual'),
  alerts: z.object({ requests: z.boolean(), messages: z.boolean(), jobs: z.boolean(), reviews: z.boolean() }),
});
export type VendorSettingsDto = z.infer<typeof vendorSettingsSchema>;
