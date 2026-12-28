/** How long a visit takes, in hours: each vendor chooses 1 to 4; 2 until they do. */
export const VISIT_HOURS = [1, 2, 3, 4] as const;
export const DEFAULT_VISIT_HOURS = 2;

const toMinutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const toClock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

/** Visit starts a vendor may offer: every hour from opening, with the whole visit before closing. */
export function possibleVisitTimes(opensAt: string, closesAt: string, hours: number = DEFAULT_VISIT_HOURS) {
  const times: string[] = [];
  for (let m = toMinutes(opensAt); m + hours * 60 <= toMinutes(closesAt); m += 60) times.push(toClock(m));
  return times;
}

/** Until the vendor chooses, they offer back-to-back visits from opening time. */
export function defaultVisitTimes(opensAt: string, closesAt: string, hours: number = DEFAULT_VISIT_HOURS) {
  return possibleVisitTimes(opensAt, closesAt, hours).filter((_, i) => i % hours === 0);
}
