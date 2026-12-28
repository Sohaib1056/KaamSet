// Shared types for the site. Real data comes from the API (lib/catalog.ts, lib/vendor-cards.ts).

export type IconName =
  | "droplets" | "zap" | "airvent" | "sparkles" | "hammer" | "paintbrush"
  | "car" | "laptop" | "scissors" | "graduation" | "camera" | "briefcase" | "truck";

export type Category = {
  slug: string;
  name: string;
  group: string;
  icon: IconName;
  image: string; // local path in /public, or a photo URL
  vendors: number;
};

/** The website's category art, kept by slug (the API holds the live categories). */
export const categories: Category[] = [
  { slug: "plumbing", name: "Plumbing", group: "Home services", icon: "droplets", image: "/images/svc-plumbing.jpg", vendors: 95 },
  { slug: "electrical", name: "Electrical", group: "Home services", icon: "zap", image: "/images/svc-electrical.jpg", vendors: 120 },
  { slug: "ac-repair", name: "AC repair", group: "Home services", icon: "airvent", image: "/images/svc-ac-repair.jpg", vendors: 80 },
  { slug: "cleaning", name: "Cleaning", group: "Cleaning", icon: "sparkles", image: "/images/svc-cleaning.jpg", vendors: 50 },
  { slug: "carpentry", name: "Carpentry", group: "Construction", icon: "hammer", image: "/images/svc-carpentry.jpg", vendors: 45 },
  { slug: "painting", name: "Painting", group: "Construction", icon: "paintbrush", image: "1562259949-e8e7689d7828", vendors: 60 },
  { slug: "mechanic", name: "Mechanic", group: "Automotive", icon: "car", image: "1487754180451-c456f719a1fc", vendors: 70 },
  { slug: "it-digital", name: "IT and digital", group: "IT and digital", icon: "laptop", image: "1517048676732-d65bc937f952", vendors: 40 },
  { slug: "beauty", name: "Beauty and salon", group: "Beauty and care", icon: "scissors", image: "1560066984-138dadb4c035", vendors: 65 },
  { slug: "tutor", name: "Tutors", group: "Education", icon: "graduation", image: "1503676260728-1c00da094a0b", vendors: 110 },
  { slug: "events", name: "Events", group: "Events", icon: "camera", image: "1511795409834-ef04bbd61622", vendors: 40 },
  { slug: "professional", name: "Professional", group: "Professional", icon: "briefcase", image: "1600880292203-757bb62b4baf", vendors: 30 },
  { slug: "transport", name: "Movers and drivers", group: "Transportation", icon: "truck", image: "1600518464441-9154a4dea21b", vendors: 35 },
];

export type PriceLevel = "budget" | "standard" | "premium";

/** A service a professional offers. There is no fixed price: the price is agreed per job. */
export type Service = {
  id: string;
  title: string;
  duration: string;
  description: string;
  includes?: string[];
  priceLevel?: PriceLevel;
  /** Cover photo of the service, when it has one. */
  image?: string;
};

export type Review = { name: string; rating: number; date: string; text: string; reply?: string | null };

export type Vendor = {
  id: string;
  name: string;
  business?: string;
  trade: string;
  category: string;
  photo: string;
  area: string;
  city: string;
  rating: number;
  reviews: number;
  jobs: number;
  experience: number;
  replyTime: string;
  available: boolean;
  /** Rough price level, a guide only: the final price is always agreed with the professional. */
  priceLevel: PriceLevel;
  checks: string[];
  about: string;
  /** Businesses only: team size, where it works from, and whether it says it is registered. */
  businessDetails?: { teamSize: string | null; place: string | null; registered: boolean } | null;
  services: Service[];
  /** Past work the vendor shows (paid plans only). */
  portfolio: { src: string; kind: "photo" | "video"; caption: string }[];
  reviewList: Review[];
  workDays: string;
  /** Every category the professional has a live service in (`category` is the main one). */
  categories?: string[];
  serviceAreas?: string[];
  /** The shop or work base on the map, when the vendor set it. */
  location?: { lat: number; lng: number } | null;
  /** Set when results are sorted nearest first. */
  distanceKm?: number;
};

export const priceOrder: Record<PriceLevel, number> = { budget: 1, standard: 2, premium: 3 };
export const priceLabel: Record<PriceLevel, string> = { budget: "Budget friendly", standard: "Standard", premium: "Premium" };

export type JobStatus = "Requested" | "Confirmed" | "In progress" | "Completed" | "Cancelled";
