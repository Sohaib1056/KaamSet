import { cacheLife } from "next/cache";
import type { Category, IconName, Vendor } from "./data";
import { artFor, toVendor, type ApiVendorCard, type ApiVendorProfile } from "./vendor-cards";

export { replyTime } from "./vendor-cards";

/**
 * Public data from the KaamSet API, read on the server and cached for a few minutes.
 * Used by the public pages: home, services, find professionals and profiles.
 */
const API = (process.env.API_URL ?? "http://localhost:4000").trim().replace(/\/+$/, "");

/** Waits between tries while the API restarts (a deploy of the API and of the website often run at the same time). */
const RETRY_MS = [3000, 6000, 10000, 15000];

async function get<T>(path: string): Promise<T | null> {
  // The API answers only the website: the shared secret goes with every call (see src/proxy.ts).
  const secret = process.env.PROXY_SECRET;
  for (let i = 0; ; i++) {
    let res: Response | null = null;
    try {
      res = await fetch(`${API}/api/v1${path}`, secret ? { headers: { "x-kaamset-proxy": secret } } : undefined);
    } catch (e) {
      if (i >= RETRY_MS.length) throw e;
    }
    if (res) {
      if (res.status === 404) return null;
      if (res.ok) return (await res.json()) as T;
      if (res.status < 500 || i >= RETRY_MS.length) throw new Error(`KaamSet API answered ${res.status} for ${path}`);
    }
    await new Promise((done) => setTimeout(done, RETRY_MS[i]));
  }
}

// ───────────── Shapes the API returns ─────────────

type ApiCategory = { slug: string; name: string; group: string; icon: string; vendors: number };
export type City = { name: string; live: boolean; areas: string[] };

// ───────────── What the pages call ─────────────

export async function listCategories(): Promise<Category[]> {
  "use cache";
  cacheLife("minutes");
  const list = (await get<ApiCategory[]>("/categories")) ?? [];
  return list.map((c) => ({ ...c, icon: c.icon as IconName, image: artFor(c.slug) }));
}

export async function listCities(): Promise<City[]> {
  "use cache";
  cacheLife("hours");
  return (await get<City[]>("/cities")) ?? [];
}

/** Every public professional, best first (Featured, then Verified, then by rating). */
export async function listVendors(): Promise<Vendor[]> {
  "use cache";
  cacheLife("minutes");
  return ((await get<ApiVendorCard[]>("/vendors?limit=200")) ?? []).map(toVendor);
}

/** One public profile with services, work photos and reviews; null when it is not public. */
export async function findVendor(slug: string): Promise<Vendor | null> {
  "use cache";
  cacheLife("minutes");
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) return null;
  const v = await get<ApiVendorProfile>(`/vendors/${slug}`);
  return v && toVendor(v);
}

/** Contact details and plan prices, as the admin set them in Settings. */
export type SiteInfo = { contact: { phone: string; whatsapp: string; email: string; address: string }; prices: { verified: number; featured: number; boost: number } };

const SITE_DEFAULTS: SiteInfo = {
  contact: { phone: "03000000000", whatsapp: "03000000000", email: "support@kaamset.pk", address: "Gujranwala" },
  prices: { verified: 999, featured: 2499, boost: 500 },
};

export async function siteInfo(): Promise<SiteInfo> {
  "use cache";
  cacheLife("minutes");
  try {
    return (await get<SiteInfo>("/settings")) ?? SITE_DEFAULTS;
  } catch {
    return SITE_DEFAULTS; // the API is down: the page still shows
  }
}
