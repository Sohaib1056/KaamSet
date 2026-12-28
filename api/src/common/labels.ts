/** Words the portals show for stored values. */
export const planLabel = { basic: 'Basic', verified: 'Verified', featured: 'Featured' } as const;
export const planItemLabel = { verified: 'Verified', featured: 'Featured', boost: 'Boost' } as const;
export const bookingStatusLabel = {
  requested: 'Requested',
  confirmed: 'Confirmed',
  in_progress: 'In progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
} as const;

/** A paid plan runs for 30 days from the day our team turns it on; a boost for 7. */
export const PLAN_DAYS = 30;
export const BOOST_DAYS = 7;
export const DAY_MS = 24 * 3600 * 1000;
