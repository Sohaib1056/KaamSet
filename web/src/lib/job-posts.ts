/** Job posts and offers as the API returns them. Estimates are a rough guide; the price is agreed after checking the work. */

export type JobPostStatus = "open" | "hired" | "closed";
export type OfferStatus = "new" | "accepted" | "not_chosen";

type PostBase = {
  /** The public number: 301 is shown as P-301. */
  id: number;
  ref: string;
  status: JobPostStatus;
  title: string;
  category: { slug: string; name: string };
  area: string;
  whenNeeded: string;
  budget: number | null;
  details: string;
  photos: string[];
  createdAt: string;
};

export type Offer = {
  id: string;
  status: OfferStatus;
  message: string;
  estimate: [number, number] | null;
  canStart: string;
  createdAt: string;
  vendor: { id: string; name: string; trade: string; photo: string | null; rating: number; reviews: number; checks: string[] };
};

/** GET /job-posts: the customer's own posts with every offer. */
export type JobPost = PostBase & { offers: Offer[] };

/** One job on the vendor's job board, with this vendor's own offer if they sent one. */
export type BoardJob = PostBase & {
  /** From the vendor's shop to the job's area; the board lists the nearest first. */
  distanceKm: number | null;
  customer: string;
  /** In a category the vendor offers; the board shows these first. */
  myWork: boolean;
  offers: number;
  myOffer: { message: string; estimate: [number, number] | null; canStart: string; status: OfferStatus; createdAt: string } | null;
};

/** GET /vendor/job-board. Sending offers is part of the paid plans. */
export type JobBoard = { locked: boolean; jobs: BoardJob[] };

export const postStatusLabel: Record<JobPostStatus, string> = { open: "Open", hired: "Professional chosen", closed: "Closed" };
export const offerStatusLabel: Record<OfferStatus, string> = { new: "Waiting", accepted: "Chosen", not_chosen: "Not chosen" };

export const whenOptions = ["Today (urgent)", "This week", "Within 2 weeks", "I'm flexible"];
export const startOptions = ["Today", "Tomorrow", "In 2 days", "This week", "Next week"];
