import { z } from 'zod';
import { areaName } from '../../locations/dto/area-name.schema.js';
import { pointSchema } from '../../locations/dto/point.schema.js';
import { fileKey, mobile, slug, time, weekDays } from '../../../common/schemas.js';
import { DEFAULT_VISIT_HOURS, possibleVisitTimes, VISIT_HOURS } from '../visit-times.js';

export const teamSizes = ['2-5', '6-10', '11-25', '26+'] as const;
export const businessPlaces = ['shop', 'workshop', 'office', 'home'] as const;

/** PUT /vendor/profile: everything on the vendor's own profile page. */
export const vendorProfileSchema = z
  .object({
    name: z.string().trim().min(2, 'Enter your full name.').max(80),
    /** Empty for a person working alone. */
    business: z.string().trim().max(80).nullable().transform((v) => v || null),
    /** Businesses only, chosen from options; ignored for a person working alone. */
    teamSize: z.enum(teamSizes).nullable().default(null),
    businessPlace: z.enum(businessPlaces).nullable().default(null),
    registered: z.boolean().default(false),
    category: slug,
    experienceYears: z.number().int().min(0).max(60),
    about: z.string().trim().min(30, 'Write at least 30 characters about your work.').max(400),
    whatsapp: z.union([mobile, z.literal('').transform(() => null), z.null()]),
    /**
     * Areas the vendor works in, by name: from the list, or typed in (a new name becomes a new area).
     * The first is their home area unless it is already one of them.
     */
    /** The shop or work base on the map, shown to customers. Left out: unchanged; null: removed. */
    location: pointSchema.nullable().optional(),
    areas: z.array(areaName).min(1, 'Choose at least one area.').max(20, 'Choose up to 20 areas.'),
    workDays: z.array(z.enum(weekDays)).min(1, 'Choose at least one working day.'),
    opensAt: time,
    closesAt: time,
    /** How long each visit takes, in hours. */
    visitHours: z
      .number()
      .int()
      .refine((h) => (VISIT_HOURS as readonly number[]).includes(h), 'Choose 1, 2, 3 or 4 hours.')
      .default(DEFAULT_VISIT_HOURS),
    /** Start times of the visits the vendor offers on working days. */
    visitTimes: z.array(time).min(1, 'Choose at least one visit time.').max(24),
    photo: fileKey.nullable(),
    takingWork: z.boolean(),
  })
  .refine((p) => !p.business || p.teamSize, { message: 'Choose how many people work in your business.', path: ['teamSize'] })
  .refine((p) => !p.business || p.businessPlace, { message: 'Choose where your business works from.', path: ['businessPlace'] })
  .refine((p) => p.closesAt > p.opensAt, { message: 'Closing time must be after opening time.', path: ['closesAt'] })
  .refine((p) => possibleVisitTimes(p.opensAt, p.closesAt, p.visitHours).length > 0, {
    message: 'Keep at least the length of one visit between opening and closing.',
    path: ['closesAt'],
  })
  .refine((p) => p.visitTimes.every((t) => possibleVisitTimes(p.opensAt, p.closesAt, p.visitHours).includes(t)), {
    message: 'Each visit must start on the hour and end before closing time.',
    path: ['visitTimes'],
  })
  .transform((p) => ({ ...p, visitTimes: [...new Set(p.visitTimes)].sort() }));
export type VendorProfileDto = z.infer<typeof vendorProfileSchema>;
