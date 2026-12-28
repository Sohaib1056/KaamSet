import { categories as categoryArt, type PriceLevel, type Vendor } from "./data";

/** Vendor cards and profiles as the API returns them, mapped to the website's Vendor type. Safe in the browser too. */

// ───────────── Shapes the API returns ─────────────

export type ApiVendorCard = {
  id: string;
  /** The shop pin, public: shown on the search map and the profile. */
  location: { lat: number; lng: number } | null;
  name: string;
  business: string | null;
  trade: string;
  category: string | null;
  categories: string[];
  photo: string | null;
  area: string;
  city: string;
  rating: number;
  reviews: number;
  jobs: number;
  experience: number;
  replyMinutes: number | null;
  available: boolean;
  checks: string[];
  priceLevel: PriceLevel;
  services: { id: string; title: string }[];
  distanceKm?: number;
};
export type ApiVendorProfile = Omit<ApiVendorCard, "services"> & {
  about: string;
  businessDetails: { teamSize: string | null; place: string | null; registered: boolean } | null;
  workDays: string | null;
  serviceAreas: string[];
  services: { id: string; title: string; description: string; duration: string; includes: string[]; priceLevel: PriceLevel; images: (string | null)[] }[];
  portfolio: { file: string | null; kind: "photo" | "video"; caption: string }[];
  reviewList: { name: string; rating: number; text: string; reply: string | null; createdAt: string }[];
};

// ───────────── Mapping to the website's types ─────────────

/** Category photos are part of the website's design, kept by slug. */
const PLACEHOLDER_PHOTO = "/images/svc-plumbing.jpg";
export const artFor = (slug: string) => categoryArt.find((c) => c.slug === slug)?.image ?? PLACEHOLDER_PHOTO;

/** "30 min", "1 hour", "2 hours". */
export function replyTime(minutes: number | null) {
  if (minutes === null) return "a few hours";
  if (minutes < 60) return `${Math.max(5, Math.round(minutes / 5) * 5)} min`;
  const hours = Math.round(minutes / 60);
  return hours === 1 ? "1 hour" : `${hours} hours`;
}

/** "2 weeks ago", for review dates. */
function timeAgo(iso: string) {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days < 1) return "Today";
  if (days < 7) return days === 1 ? "Yesterday" : `${days} days ago`;
  if (days < 30) return `${Math.floor(days / 7)} week${days < 14 ? "" : "s"} ago`;
  if (days < 365) return `${Math.floor(days / 30)} month${days < 60 ? "" : "s"} ago`;
  return `${Math.floor(days / 365)} year${days < 730 ? "" : "s"} ago`;
}

export function toVendor(v: ApiVendorCard | ApiVendorProfile): Vendor {
  const profile = "about" in v ? v : null;
  return {
    id: v.id,
    name: v.name,
    business: v.business ?? undefined,
    trade: v.trade,
    category: v.category ?? "",
    categories: v.categories,
    photo: v.photo ?? PLACEHOLDER_PHOTO,
    area: v.area,
    city: v.city,
    rating: v.rating,
    reviews: v.reviews,
    jobs: v.jobs,
    experience: v.experience,
    replyTime: replyTime(v.replyMinutes),
    available: v.available,
    checks: v.checks,
    priceLevel: v.priceLevel,
    distanceKm: v.distanceKm,
    about: profile?.about ?? "",
    businessDetails: profile?.businessDetails ?? null,
    workDays: profile?.workDays ?? "Ask the professional",
    serviceAreas: profile?.serviceAreas,
    location: v.location ?? null,
    services: profile
      ? profile.services.map((s) => ({ id: s.id, title: s.title, description: s.description, duration: s.duration, includes: s.includes, priceLevel: s.priceLevel, image: s.images[0] ?? undefined }))
      : v.services.map((s) => ({ id: s.id, title: s.title, description: "", duration: "" })),
    portfolio: profile?.portfolio.flatMap((p) => (p.file ? [{ src: p.file, kind: p.kind, caption: p.caption }] : [])) ?? [],
    reviewList: profile?.reviewList.map((r) => ({ name: r.name, rating: r.rating, text: r.text, reply: r.reply, date: timeAgo(r.createdAt) })) ?? [],
  };
}
