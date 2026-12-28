import { weekDays } from '../../common/schemas.js';

/** "09:00" as "9 AM", "13:30" as "1:30 PM". */
function clock(t: string) {
  const [h = 0, m = 0] = t.split(':').map(Number);
  const hour = h % 12 || 12;
  return `${hour}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h < 12 ? 'AM' : 'PM'}`;
}

/** Working days and hours as one line for profiles: "Mon to Sat, 9 AM to 7 PM". */
export function workHoursText(days: string[], opensAt: string | null, closesAt: string | null) {
  if (!days.length) return null;
  const order = weekDays.filter((d) => days.includes(d));
  const idx = order.map((d) => weekDays.indexOf(d));
  const inARow = idx.every((v, i) => i === 0 || v === idx[i - 1]! + 1);
  const dayText = order.length === 7 ? 'Every day' : inARow && order.length > 2 ? `${order[0]} to ${order.at(-1)}` : order.join(', ');
  return opensAt && closesAt ? `${dayText}, ${clock(opensAt)} to ${clock(closesAt)}` : dayText;
}
