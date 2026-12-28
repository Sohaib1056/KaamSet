import { weekDays } from '../../common/schemas.js';
import { DEFAULT_VISIT_HOURS } from '../vendors/visit-times.js';

/** KaamSet works in Pakistan time: UTC+5 all year, no daylight saving. */
const PK_OFFSET_MS = 5 * 3600 * 1000;
const DAY_MS = 24 * 3600 * 1000;

/** Customers book up to two weeks ahead, and at least an hour before the visit. */
export const BOOKING_DAYS = 14;
export const MIN_NOTICE_MS = 3600 * 1000;

/** A Basic vendor receives this many booking requests a calendar month. */
export const BASIC_MONTHLY_REQUESTS = 3;

/** The visit that starts at `time` ("11:00") on `date` ("2026-12-26"), Pakistan time, lasting `hours`. */
export function visitWindow(date: string, time: string, hours: number = DEFAULT_VISIT_HOURS) {
  const start = new Date(`${date}T${time}:00+05:00`);
  return { start, end: new Date(start.getTime() + hours * 3600 * 1000) };
}

/** The Pakistan calendar day of a moment: "2026-12-26" and "Sat". */
export function pkDay(at: Date) {
  const local = new Date(at.getTime() + PK_OFFSET_MS);
  return { date: local.toISOString().slice(0, 10), weekDay: weekDays[(local.getUTCDay() + 6) % 7]! };
}

/** The next `count` Pakistan days, starting today. */
export function nextDays(now: Date, count = BOOKING_DAYS) {
  return Array.from({ length: count }, (_, i) => pkDay(new Date(now.getTime() + i * DAY_MS)));
}

/** Midnight on the 1st of this month, Pakistan time. */
export function monthStart(now: Date) {
  const local = new Date(now.getTime() + PK_OFFSET_MS);
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), 1) - PK_OFFSET_MS);
}

/** Whether a visit can still be booked: far enough ahead and not past the booking window. */
export function bookable(start: Date, now: Date) {
  return start.getTime() >= now.getTime() + MIN_NOTICE_MS && start.getTime() < now.getTime() + BOOKING_DAYS * DAY_MS;
}

const dayFormat = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Karachi', weekday: 'short', day: 'numeric', month: 'short' });
const timeFormat = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Karachi', hour: 'numeric', minute: '2-digit' });

/** "Sat 26 Dec, 11:00 AM" in Pakistan time, for notices. */
export function visitLabel(start: Date) {
  return `${dayFormat.format(start).replace(',', '')}, ${timeFormat.format(start)}`;
}

/** Midnight (Pakistan time) `daysBack` days before today: pkDayStart(now, 0) is the start of today. */
export function pkDayStart(now: Date, daysBack = 0) {
  return new Date(Date.parse(`${pkDay(now).date}T00:00:00+05:00`) - daysBack * DAY_MS);
}

/** Whole Pakistan days between `at` and `now`: 0 today, 1 yesterday. */
export function pkDaysAgo(at: Date, now: Date) {
  return Math.round((Date.parse(pkDay(now).date) - Date.parse(pkDay(at).date)) / DAY_MS);
}
