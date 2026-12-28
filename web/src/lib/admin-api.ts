import type { WorkPlace } from "./vendor-portal";
import type { PriceLevel } from "./data";
// What the admin API returns (/api/v1/admin/...). Dates are ISO strings, shown in Pakistan time.

export type PlanName = "Basic" | "Verified" | "Featured";
export type AdminArea =
  | "dashboard" | "bookings" | "vendors" | "verification" | "services" | "plans" | "cash"
  | "complaints" | "reviews" | "customers" | "categories" | "cities" | "reports" | "settings";

export type AdminMe = { name: string; email: string; role: "Owner" | "Support" | "Checks"; areas: AdminArea[] };

const TZ = "Asia/Karachi";

/** "18 Dec 2026". */
export const dateLabel = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { timeZone: TZ, day: "numeric", month: "short", year: "numeric" });

/** "23 Dec, 10:20 AM". */
export const stampLabel = (iso: string) =>
  `${new Date(iso).toLocaleDateString("en-GB", { timeZone: TZ, day: "numeric", month: "short" })}, ${new Date(iso).toLocaleTimeString("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit" })}`;

/** "3 hours ago", "2 days ago". */
export function agoLabel(iso: string, now = Date.now()) {
  const mins = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60_000));
  if (mins < 60) return mins <= 1 ? "Just now" : `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

/* Dashboard */

export type QueueRow = { key: string; main: string; sub: string; side: string };
export type AdminDashboard = {
  customers: { total: number; thisWeek: number };
  vendors: { total: number; thisWeek: number };
  paidPlans: { total: number; monthly: number };
  byPlan: { plan: PlanName; count: number }[];
  verification: { count: number; rows: QueueRow[] };
  services: { count: number; rows: QueueRow[] };
  planRequests: { count: number; rows: QueueRow[] };
  complaints: { count: number; rows: QueueRow[] };
  newestVendors: { id: string; name: string; business: string; category: string; area: string; joined: string }[];
};

/* Vendors */

export type VendorState = "Active" | "Suspended";
export type AdminVendor = {
  id: string;
  slug: string | null;
  name: string;
  business: string;
  category: string;
  area: string;
  phone: string;
  email: string;
  plan: PlanName;
  planEnds: string | null;
  /** How many trust levels are approved; levels lists them. */
  level: number;
  levels: number[];
  services: number;
  rating: number;
  reviews: number;
  jobsDone: number;
  joined: string;
  state: VendorState;
  stateReason: string | null;
};
export type AdminVendorDetail = AdminVendor & {
  serviceList: { id: string; title: string; status: "under_review" | "live" | "paused" | "changes_needed"; category: string }[];
};

/* Checks */

export type VerifyRequest = {
  id: string;
  vendorId: string;
  vendor: string;
  business: string;
  phone: string;
  level: number;
  levelName: string;
  files: { id: string; label: string }[];
  /** What the vendor typed, e.g. two customer references. */
  note: string | null;
  submitted: string;
};

export type ServiceReview = {
  id: string;
  vendorId: string;
  vendor: string;
  business: string;
  plan: PlanName;
  title: string;
  category: string;
  description: string;
  includes: string[];
  workPlaces: WorkPlace[];
  duration: string;
  priceLevel: PriceLevel;
  phone: string;
  /** A change to a service that was checked before, not a new one. */
  edited: boolean;
  /** What our team asked for last time, when this is a fix. */
  lastNote: string | null;
  photos: string[];
  submitted: string;
};

/* Plans and money */

export type PlanRequestState = "New" | "Contacted" | "Active" | "Declined";
export type PlanRequest = {
  id: string;
  vendorId: string;
  vendor: string;
  business: string;
  phone: string;
  current: PlanName;
  wants: "Verified" | "Featured" | "Boost";
  service: string | null;
  date: string;
  state: PlanRequestState;
};
export type PaidVendor = { id: string; business: string; phone: string; plan: PlanName; planEnds: string | null };

export type PaymentMethod = "cash_at_office" | "jazzcash" | "easypaisa" | "bank_transfer";
export const paymentMethods: { value: PaymentMethod; label: string }[] = [
  { value: "cash_at_office", label: "Cash at office" },
  { value: "jazzcash", label: "JazzCash" },
  { value: "easypaisa", label: "Easypaisa" },
  { value: "bank_transfer", label: "Bank transfer" },
];
export type PlanPayment = {
  id: string;
  date: string;
  vendor: string;
  vendorId: string;
  item: "Verified" | "Featured" | "Boost";
  amount: number;
  method: string;
  reference: string | null;
  by: string;
};

export type CashState = "Recorded" | "Missing" | "Disputed";
export type JobCash = {
  jobId: string;
  job: number;
  date: string;
  vendor: string;
  vendorId: string;
  customer: string;
  service: string;
  amount: number | null;
  state: CashState;
  note: string | null;
  /** Number of the open complaint about this job. */
  complaint: number | null;
};

/* Support desk */

export type ComplaintState = "Open" | "In review" | "Resolved";
export const complaintOutcomes = [
  "Talked to both, problem solved",
  "Warned the professional",
  "Suspended the professional",
  "Warned the customer",
  "No action needed",
] as const;
export type Complaint = {
  id: string;
  number: number;
  from: "Customer" | "Vendor";
  name: string;
  phone: string;
  fromId: string;
  against: string;
  againstPhone: string;
  againstId: string | null;
  againstRole: "customer" | "vendor" | "admin" | null;
  bookingId: string | null;
  booking: number | null;
  service: string;
  reason: string;
  text: string;
  date: string;
  urgent: boolean;
  state: ComplaintState;
  notes: { by: string; time: string; text: string }[];
  outcome: string | null;
};

export type ReviewState = "Live" | "Reported" | "Hidden";
export const hideReasons = [
  "Fake or paid review",
  "Has phone numbers or links",
  "Rude or abusive words",
  "Not a real customer of this vendor",
  "Wrong facts proven by the booking",
] as const;
export type AdminReview = {
  id: string;
  customer: string;
  vendor: string;
  vendorId: string;
  jobId: string;
  job: number;
  rating: number;
  date: string;
  text: string;
  state: ReviewState;
  flag: string | null;
  hiddenReason: string | null;
};

export type AdminBookingStatus = "Requested" | "Confirmed" | "In progress" | "Completed" | "Cancelled";
export const adminCancelReasons = ["Customer asked to cancel", "Vendor cannot come", "Duplicate or test booking", "Breaks the rules", "Other"];
export type AdminBooking = {
  id: string;
  number: number;
  service: string;
  category: string;
  customer: string;
  customerId: string;
  vendor: string;
  vendorId: string;
  area: string;
  when: string;
  status: AdminBookingStatus;
  price: number | null;
  cash: boolean | null;
  note: string | null;
  complaint: string | null;
  events: { time: string; text: string }[];
};

export type CustomerState = "Active" | "Blocked";
export type AdminCustomer = {
  id: string;
  name: string;
  email: string;
  phone: string;
  area: string;
  joined: string;
  lastActive: string | null;
  bookings: number;
  jobPosts: number;
  reviews: number;
  complaints: number;
  state: CustomerState;
  stateReason: string | null;
};
export type AdminCustomerDetail = AdminCustomer & {
  history: { id: string; number: number; service: string; vendor: string; date: string; status: AdminBookingStatus }[];
  related: { id: string; number: number; reason: string; state: "open" | "in_review" | "resolved"; raisedByThem: boolean; date: string }[];
};

/* Catalog */

export const categoryGroups = ["Home services", "Cleaning", "Construction", "Automotive", "IT and digital", "Beauty and care", "Education", "Events", "Professional", "Transportation"] as const;
/** The icon a new category gets from its group. */
export const groupIcon: Record<CategoryGroup, string> = {
  "Home services": "zap",
  Cleaning: "sparkles",
  Construction: "hammer",
  Automotive: "car",
  "IT and digital": "laptop",
  "Beauty and care": "scissors",
  Education: "graduation",
  Events: "camera",
  Professional: "briefcase",
  Transportation: "truck",
};
export type CategoryGroup = (typeof categoryGroups)[number];
export type AdminCategory = { slug: string; name: string; group: CategoryGroup; icon: string; trade: string; shown: boolean; vendors: number; services: number; bookings: number };
export type CategoryRequest = { id: string; name: string; askedBy: number; last: string };

export type CityState = "Live" | "Coming soon" | "Paused";
export const cityStateValue: Record<CityState, "live" | "coming_soon" | "paused"> = { Live: "live", "Coming soon": "coming_soon", Paused: "paused" };
/** `onMap`: the area has a centre on the map, used for "near me" and job distances. */
export type CityArea = { id: string; name: string; hidden: boolean; onMap: boolean; vendors: number; customers: number };
export type AdminCity = { id: string; name: string; state: CityState; areas: CityArea[] };

/* Reports */

export type ReportPeriod = "this_month" | "last_month" | "last_3_months";
export type ReportNumbers = {
  bookings: number;
  completed: number;
  cancelled: number;
  cashRecorded: number;
  planIncome: number;
  boostIncome: number;
  newVendors: number;
  newCustomers: number;
  weeks: { label: string; bookings: number; completed: number }[];
  categories: { name: string; bookings: number; cash: number }[];
  areas: { name: string; bookings: number }[];
  plans: { name: string; vendors: number; income: number }[];
};
export type Report = { period: ReportPeriod; from: string; to: string; current: ReportNumbers; previous: ReportNumbers | null };

/* Settings */

export type SiteSettings = {
  contact: { phone: string; whatsapp: string; email: string; address: string };
  prices: { verified: number; featured: number; boost: number };
  vendorSignupOpen: boolean;
};
export type TeamRole = "Owner" | "Support" | "Checks";
export type TeamMember = { id: string; name: string; email: string; phone: string; role: TeamRole; you: boolean };

/** Writes rows as a CSV file and downloads it. */
export function downloadCsv(name: string, rows: (string | number | null)[][]) {
  const cell = (v: string | number | null) => {
    const s = v === null ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const blob = new Blob([rows.map((r) => r.map(cell).join(",")).join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  URL.revokeObjectURL(url);
}

/** The message to show for a failed save. */
export const errorText = (e: unknown) => (e instanceof Error && e.message ? e.message : "Something went wrong. Please try again.");

export type AuditEntry = { id: string; by: string; action: string; target: string; reason: string | null; at: string };
