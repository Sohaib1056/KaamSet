import type { Point } from "@/components/pin-map";
import type { JobStatus } from "@/lib/data";

/** Bookings as the API returns them (GET /bookings for customers, GET /vendor/bookings for vendors). */

export type BookingStatus = "requested" | "confirmed" | "in_progress" | "completed" | "cancelled";

export const statusLabel: Record<BookingStatus, JobStatus> = {
  requested: "Requested",
  confirmed: "Confirmed",
  in_progress: "In progress",
  completed: "Completed",
  cancelled: "Cancelled",
};

/** Still going: the customer may follow it and, until the work starts, cancel it. */
export const activeStatuses: BookingStatus[] = ["requested", "confirmed", "in_progress"];

type BookingBase = {
  /** The public number: 1042 is shown as J-1042. */
  id: number;
  ref: string;
  status: BookingStatus;
  service: { id: string; title: string };
  visitStart: string;
  visitEnd: string;
  area: string;
  details: string;
  /** Set once the customer and professional agree a price. There are no fixed prices. */
  agreedPrice: number | null;
  cancelReason: string | null;
  cancelledBy: "customer" | "vendor" | null;
  /** The customer's review and the professional's public reply. */
  review: { rating: number; text: string; reply: string | null } | null;
  /** The latest problem the viewer reported about this booking. */
  problem: Problem | null;
  createdAt: string;
  events: { at: string; text: string }[];
};

/** A problem someone reported; the KaamSet team decides it. */
export type Problem = { ref: string; reason: string; state: "open" | "in_review" | "resolved"; outcome: string | null; createdAt: string };

export const problemStateLabel: Record<Problem["state"], string> = { open: "Sent to our team", in_review: "Our team is checking", resolved: "Decided" };

export type CustomerBooking = BookingBase & {
  address: string;
  /** Where the visit is on the map, when the customer set it. */
  location: Point | null;
  /** Cash the professional noted when finishing the job. */
  cashPaid: number | null;
  canReview: boolean;
  /** Phone and WhatsApp appear once the professional accepts. */
  vendor: { id: string; name: string; trade: string; photo: string | null; phone: string | null; whatsapp: string | null };
};

export type VendorBooking = BookingBase & {
  /** The full address, map pin and phone appear once the vendor accepts. */
  address: string | null;
  location: Point | null;
  customer: { name: string; phone: string | null };
  /** The cash noted when the job was finished. */
  cash: { amount: number; material: number | null; state: "recorded" | "missing" | "disputed" } | null;
};

export type VendorBookings = { bookings: VendorBooking[]; monthly: { used: number; limit: number | null } };

/** GET /vendors/:slug/availability. */
export type Availability = {
  takingWork: boolean;
  fullyBooked: boolean;
  /** How long each of this professional's visits takes, in hours. */
  visitHours: number;
  days: { date: string; weekDay: string; slots: { time: string; free: boolean }[] }[];
};

export const cancelReasons = ["My plans changed", "I found someone else", "The time does not suit me", "The work is not needed now", "Other"];
export const customerProblemReasons = ["Did not come", "Came very late", "Asked for more money than agreed", "Poor or unfinished work", "Rude or unsafe behaviour", "Other"];
export const vendorProblemReasons = ["Customer was not there", "Customer did not pay", "Rude or unsafe behaviour", "Other"];
export const declineReasons = ["I am busy at that time", "This is outside my work area", "I do not do this kind of work", "Other"];

/* Dates and times are shown in Pakistan time, wherever the visitor is. */

const TZ = "Asia/Karachi";
const dateKey = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: TZ });

/** "Today", "Tomorrow", "Yesterday" or "Sat 28 Dec". */
export function dayLabel(iso: string, now = new Date()) {
  const key = dateKey(new Date(iso));
  const shift = (days: number) => dateKey(new Date(now.getTime() + days * 86_400_000));
  if (key === shift(0)) return "Today";
  if (key === shift(1)) return "Tomorrow";
  if (key === shift(-1)) return "Yesterday";
  return new Date(iso).toLocaleDateString("en-GB", { timeZone: TZ, weekday: "short", day: "numeric", month: "short" });
}

/** "3:00 PM". */
export const timeLabel = (iso: string) => new Date(iso).toLocaleTimeString("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit" });

/** "Today, 3:00 PM". */
export const whenLabel = (iso: string) => `${dayLabel(iso)}, ${timeLabel(iso)}`;

/** "11:00" -> "11:00 AM". */
export function clockLabel(time: string) {
  const [h = 0, m = 0] = time.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

/** "PKR 1,200". */
export const pkr = (n: number) => `PKR ${n.toLocaleString("en-US")}`;
