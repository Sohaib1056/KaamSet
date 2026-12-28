import type { ApiServiceStatus, PlanId } from "./vendor-api";

/** GET /vendor/dashboard. */
export type VendorDashboard = {
  business: string | null;
  memberSince: string | null;
  plan: PlanId;
  steps: { label: string; done: boolean; href: string }[];
  stats: {
    views: number;
    requests: { used: number; limit: number | null };
    services: { live: number; underReview: number; changesNeeded: number; paused: number };
    rating: number;
    reviews: number;
  };
  services: { id: string; title: string; category: string; status: ApiServiceStatus; updatedAt: string }[];
};

/** GET /vendor/analytics?days=7|30. */
export type VendorAnalytics = {
  days: 7 | 30;
  views: number;
  viewsBefore: number;
  contacts: number;
  requests: number;
  accepted: number;
  done: number;
  /** Average minutes to answer a request; null when nothing was answered. */
  replyMins: number | null;
  daily: { label: string; views: number }[];
  sources: { label: string; share: number }[];
  services: { title: string; views: number; requests: number; done: number }[];
  areas: { name: string; requests: number }[];
};

/** GET /vendor/earnings: cash from the last 30 days. */
export type CashRecord = {
  job: number;
  at: string;
  daysAgo: number;
  customer: string;
  service: string;
  amount: number;
  material: number | null;
  disputed: boolean;
};

/** GET /vendor/reviews. */
export type VendorReview = {
  id: string;
  job: number;
  customer: string;
  service: string;
  rating: number;
  text: string;
  reply: string | null;
  reported: boolean;
  createdAt: string;
};

export const reviewReportReasons = ["Not my customer", "Rude or abusive words", "Wrong facts about the job", "Other"];
