import type { BusinessPlace, TeamSize } from "./vendor-portal";
// What the vendor portal's API routes return, and small helpers to show it.

import type { PriceLevel } from "./data";
import type { ServiceStatus, WorkPlace } from "./vendor-portal";
import type { Point } from "@/components/pin-map";

export type PlanId = "basic" | "verified" | "featured";
export type FileRef = { key: string; url: string };

/** GET /vendor/profile. `complete` is false for a new vendor who has not saved a profile yet. */
export type VendorProfile = {
  complete: boolean;
  slug: string | null;
  name: string;
  email: string;
  phone: string | null;
  business: string | null;
  teamSize: TeamSize | null;
  businessPlace: BusinessPlace | null;
  registered: boolean;
  category: string | null;
  experienceYears: number;
  about: string;
  whatsapp: string | null;
  areas: string[];
  /** The shop or work base on the map, shown on the public profile. */
  location: Point | null;
  workDays: string[];
  opensAt: string;
  closesAt: string;
  /** How long each visit takes, 1 to 4 hours. */
  visitHours: number;
  /** Start times ("11:00") of the visits the vendor offers on working days. */
  visitTimes: string[];
  photo: FileRef | null;
  takingWork: boolean;
  plan: PlanId;
  planUntil: string | null;
  memberSince: string | null;
};

export type ApiServiceStatus = "under_review" | "live" | "changes_needed" | "paused";

/** GET /vendor/services. */
export type MyService = {
  id: string;
  slug: string;
  title: string;
  description: string;
  includes: string[];
  workPlaces: WorkPlace[];
  duration: string;
  priceLevel: PriceLevel;
  status: ApiServiceStatus;
  /** Message from our team when changes are needed. */
  reviewNote: string | null;
  updatedAt: string;
  category: { slug: string; name: string };
  photos: FileRef[];
};

export const statusLabel: Record<ApiServiceStatus, ServiceStatus> = {
  live: "Live",
  under_review: "Under review",
  changes_needed: "Changes needed",
  paused: "Paused",
};

/** GET /vendor/portfolio. */
export type PortfolioEntry = {
  id: string;
  key: string;
  url: string;
  kind: "photo" | "video";
  caption: string;
  createdAt: string;
  service: { id: string; title: string } | null;
};

export type LevelState = "approved" | "submitted" | "rejected" | "not_started";

/** GET /vendor/verification. */
export type VerificationOverview = {
  locked: boolean;
  levels: {
    level: number;
    title: string;
    needsFiles: boolean;
    /** Each document has its own place: uploaded under this label. */
    docs: { label: string; required: boolean }[];
    /** Typed text asked for with the level (the customer references), if any. */
    noteField: { label: string; required: boolean } | null;
    state: LevelState;
    /** Our team's note when the level was turned down. */
    note: string | null;
    /** What the vendor sent last time; each opens at /api/v1/vendor/verification/files/<id>. */
    files: { id: string; label: string }[];
    myNote: string | null;
    sentAt: string | null;
  }[];
};

/** GET /vendor/plan. Plans are paid in cash or by bank transfer; our team turns them on. */
export type PlanOverview = {
  plan: PlanId;
  planUntil: string | null;
  prices: { verified: number; featured: number; boost: number };
  openRequests: { id: string; item: "verified" | "featured" | "boost"; serviceId: string | null; state: "new" | "contacted"; createdAt: string }[];
};

export const planName: Record<PlanId, "Basic" | "Verified" | "Featured"> = { basic: "Basic", verified: "Verified", featured: "Featured" };

/** "09:00" as "9:00 AM", the way the time pickers show it. */
export function toClock(t: string) {
  const [h = 0, m = 0] = t.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

/** "9:00 PM" as "21:00", the way the API keeps it. */
export function fromClock(label: string) {
  const [, hh = "0", mm = "00", half = "AM"] = /^(\d{1,2}):(\d{2}) (AM|PM)$/.exec(label) ?? [];
  const h = (Number(hh) % 12) + (half === "PM" ? 12 : 0);
  return `${String(h).padStart(2, "0")}:${mm}`;
}

/** The visit lengths a vendor can choose. */
export const visitHourChoices = ["1 hour", "2 hours", "3 hours", "4 hours"];
export const visitHoursLabel = (h: number) => (h === 1 ? "1 hour" : `${h} hours`);

/** Visit starts a vendor may offer: every hour from opening, with the whole visit before closing. */
export function possibleVisitTimes(opensAt: string, closesAt: string, hours = 2) {
  const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  const times: string[] = [];
  for (let m = minutes(opensAt); m + hours * 60 <= minutes(closesAt); m += 60) {
    times.push(`${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`);
  }
  return times;
}

/** "11:00" -> "11:00 AM to 1:00 PM" for a 2-hour visit. */
export function visitLabel(start: string, hours = 2) {
  const end = `${String(Number(start.slice(0, 2)) + hours).padStart(2, "0")}${start.slice(2)}`;
  return `${toClock(start)} to ${toClock(end)}`;
}

/** The experience choices on the profile and the years each one is saved as. */
export const experienceChoices = [
  { label: "Less than 1 year", years: 0 },
  { label: "1 to 2 years", years: 1 },
  { label: "3 to 5 years", years: 3 },
  { label: "5 to 10 years", years: 5 },
  { label: "More than 10 years", years: 10 },
] as const;

export function experienceLabel(years: number) {
  return [...experienceChoices].reverse().find((c) => years >= c.years)!.label;
}

/** "PKR 2,499". */
export const pkr = (n: number) => `PKR ${n.toLocaleString("en-PK")}`;

/** GET /vendor/categories: every category, new ones still hidden from customers too. */
export type VendorCategory = { slug: string; name: string; group: string; icon: string; shown: boolean };
