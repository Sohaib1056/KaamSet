"use client";

import { useEffect, useMemo, useState } from "react";
import { api, ApiError } from "@/lib/api";
import type { City } from "@/lib/catalog";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowRight, BadgeCheck, List, Map as MapIcon, MapPin, RotateCcw, Search, SlidersHorizontal, X } from "lucide-react";
import { VendorResultCard } from "@/components/cards";
import { VendorsMap, type MapVendor } from "@/components/vendors-map";
import { priceLabel, priceOrder, type Category, type PriceLevel as Price, type Vendor } from "@/lib/data";
import { Button } from "@/components/ui";
import { Dropdown } from "@/components/dropdown";
import { useSession } from "@/lib/session";
import { cn, unsplash } from "@/lib/utils";
import { Photo } from "@/components/photo";

type Sort = "recommended" | "nearest" | "rating" | "reviews" | "experience" | "price";
/** How far "Nearest to me" looks. */
const NEAR_KM = 25;
/** Near a customer's home: these come first in Recommended. */
const HOME_KM = 10;
const checkOptions = ["CNIC verified", "Business verified", "Skills checked"];

/** Filters run in the browser over the public list; "Nearest to me" asks the API for distances. */
export function VendorSearch({ vendors, categories, cities }: { vendors: Vendor[]; categories: Category[]; cities: City[] }) {
  const params = useSearchParams();
  const cityNames = cities.map((c) => c.name);
  const [distances, setDistances] = useState<Map<string, number> | null>(null);
  /** Where "Nearest" measured from (home pin or the browser), marked on the map. */
  const [origin, setOrigin] = useState<{ lat: number; lng: number } | null>(null);
  const [showMap, setShowMap] = useState(false);
  const [nearNote, setNearNote] = useState("");
  const [locating, setLocating] = useState(false);
  const [q, setQ] = useState(params.get("q") ?? "");
  const [city, setCity] = useState(params.get("city") ?? cityNames[0] ?? "Gujranwala");
  const [category, setCategory] = useState(params.get("category") ?? "");
  const [area, setArea] = useState("");
  const [price, setPrice] = useState<Price | "">("");
  const [minRating, setMinRating] = useState(0);
  const [minReviews, setMinReviews] = useState(0);
  const [minExp, setMinExp] = useState(0);
  const [check, setCheck] = useState("");
  const [availableOnly, setAvailableOnly] = useState(false);
  const [sort, setSort] = useState<Sort>("recommended");
  const [showFilters, setShowFilters] = useState(false);
  const [compare, setCompare] = useState<string[]>([]);
  const [compareNote, setCompareNote] = useState("");
  const toggleCompare = (id: string) => {
    if (compare.includes(id)) {
      setCompare(compare.filter((x) => x !== id));
      setCompareNote("");
    } else if (compare.length >= 3) {
      setCompareNote("You can compare up to 3 professionals.");
    } else {
      setCompare([...compare, id]);
      setCompareNote("");
    }
  };

  const areas = useMemo(() => cities.find((c) => c.name === city)?.areas ?? [], [cities, city]);

  const { session } = useSession();
  /** Distances from a signed-in customer's home pin: professionals near home come first in "Recommended". */
  const [homeKm, setHomeKm] = useState<Map<string, number> | null>(null);
  const [home, setHome] = useState<{ lat: number; lng: number } | null>(null);
  const isCustomer = session?.role === "customer";

  useEffect(() => {
    if (!isCustomer) return;
    let gone = false;
    void (async () => {
      const pin = await api<{ location: { lat: number; lng: number } | null }>("/customer/profile").then((p) => p.location, () => null);
      if (!pin || gone) return;
      const near = await api<{ id: string; distanceKm: number }[]>(`/vendors?lat=${pin.lat}&lng=${pin.lng}&radiusKm=${HOME_KM}&limit=200`).catch(() => []);
      if (gone) return;
      setHome(pin);
      setHomeKm(new Map(near.map((n) => [n.id, n.distanceKm])));
    })();
    return () => {
      gone = true;
    };
  }, [isCustomer]);

  /** Distances from a point, from the API: the nearest sort uses them. */
  async function nearFrom(lat: number, lng: number, from: "home" | "you") {
    try {
      const near = await api<{ id: string; distanceKm: number }[]>(`/vendors?lat=${lat.toFixed(5)}&lng=${lng.toFixed(5)}&radiusKm=${NEAR_KM}`);
      setDistances(new Map(near.map((n) => [n.id, n.distanceKm])));
      setOrigin({ lat, lng });
      setSort("nearest");
      if (near.length === 0) setNearNote(`No professionals within ${NEAR_KM} km of ${from === "home" ? "your home" : "you"} yet. Choose your area instead.`);
      else if (from === "home") setNearNote("Distances are from your home pin. Change it in My Profile.");
    } catch (e) {
      setNearNote(e instanceof ApiError ? e.message : "Could not find professionals near you. Please try again.");
    }
  }

  /** Sorts nearest first: from the customer's home pin when set, else from where the browser is. */
  async function sortNearest() {
    setNearNote("");
    if (session?.role === "customer") {
      setLocating(true);
      const home = await api<{ location: { lat: number; lng: number } | null }>("/customer/profile").then((p) => p.location, () => null);
      if (home) {
        await nearFrom(home.lat, home.lng, "home");
        setLocating(false);
        return;
      }
      setLocating(false);
    }
    if (!navigator.geolocation) {
      setNearNote("Your browser cannot share a location. Choose your area instead.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        await nearFrom(coords.latitude, coords.longitude, "you");
        setLocating(false);
      },
      () => {
        setLocating(false);
        setNearNote("Location is off. Allow location for this site, or choose your area instead.");
      },
      { timeout: 10_000, maximumAge: 300_000 },
    );
  }

  function changeSort(next: Sort) {
    if (next === "nearest") return sortNearest();
    setSort(next);
    setDistances(null);
    setOrigin(null);
    setNearNote("");
  }

  const results = useMemo(() => {
    const term = q.trim().toLowerCase();
    const list = vendors
      .map((v) => (distances ? { ...v, distanceKm: distances.get(v.id) } : homeKm?.has(v.id) ? { ...v, distanceKm: homeKm.get(v.id) } : v))
      .filter((v) => {
        if (distances && v.distanceKm === undefined) return false;
        if (!distances && v.city !== city) return false;
        if (category && !(v.categories ?? [v.category]).includes(category)) return false;
        if (area && v.area !== area) return false;
        if (price && v.priceLevel !== price) return false;
        if (availableOnly && !v.available) return false;
        if (v.rating < minRating) return false;
        if (v.reviews < minReviews) return false;
        if (v.experience < minExp) return false;
        if (check && !v.checks.includes(check)) return false;
        if (term) {
          const cat = categories.find((c) => c.slug === v.category)?.name ?? "";
          const hay = `${v.name} ${v.trade} ${v.business ?? ""} ${cat} ${v.area} ${v.services.map((s) => s.title).join(" ")}`.toLowerCase();
          if (!term.split(/\s+/).some((w) => hay.includes(w))) return false;
        }
        return true;
      });
    if (sort === "nearest") list.sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
    // Recommended, for a customer with a home pin: those near home first, each group still best first.
    if (sort === "recommended" && homeKm) list.sort((a, b) => Number(b.distanceKm !== undefined) - Number(a.distanceKm !== undefined));
    if (sort === "rating") list.sort((a, b) => b.rating - a.rating);
    if (sort === "reviews") list.sort((a, b) => b.reviews - a.reviews);
    if (sort === "experience") list.sort((a, b) => b.experience - a.experience);
    if (sort === "price") list.sort((a, b) => priceOrder[a.priceLevel] - priceOrder[b.priceLevel]);
    return list;
  }, [vendors, categories, distances, homeKm, q, city, category, area, price, availableOnly, minRating, minReviews, minExp, check, sort]);

  const pinned = useMemo(
    () => results.filter((v): v is typeof v & { location: MapVendor["location"] } => !!v.location).map((v) => ({ id: v.id, name: v.name, trade: v.trade, rating: v.rating, reviews: v.reviews, location: v.location })),
    [results],
  );

  const activeCategory = categories.find((c) => c.slug === category);

  const chips = [
    activeCategory && { label: activeCategory.name, clear: () => setCategory("") },
    area && { label: area, clear: () => setArea("") },
    price && { label: priceLabel[price], clear: () => setPrice("") },
    minRating > 0 && { label: `${minRating}+ stars`, clear: () => setMinRating(0) },
    minReviews > 0 && { label: `${minReviews}+ reviews`, clear: () => setMinReviews(0) },
    minExp > 0 && { label: `${minExp}+ years experience`, clear: () => setMinExp(0) },
    check && { label: check, clear: () => setCheck("") },
    availableOnly && { label: "Available today", clear: () => setAvailableOnly(false) },
    q && { label: `“${q}”`, clear: () => setQ("") },
  ].filter(Boolean) as { label: string; clear: () => void }[];

  const clearAll = () => {
    setQ("");
    setCategory("");
    setArea("");
    setPrice("");
    setMinRating(0);
    setMinReviews(0);
    setMinExp(0);
    setCheck("");
    setAvailableOnly(false);
  };

  const filters = (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <Dropdown
        caption="Service"
        value={category}
        onChange={setCategory}
        active={!!category}
        options={[{ value: "", label: "All services" }, ...categories.map((c) => ({ value: c.slug, label: c.name }))]}
      />
      <Dropdown
        caption="Area"
        value={area}
        onChange={setArea}
        active={!!area}
        options={[{ value: "", label: "All areas" }, ...areas]}
      />
      <Dropdown
        caption="Price level"
        value={price}
        onChange={(v) => setPrice(v as Price | "")}
        active={!!price}
        options={[
          { value: "", label: "Any price" },
          { value: "budget", label: "Budget friendly (Rs)" },
          { value: "standard", label: "Standard (Rs Rs)" },
          { value: "premium", label: "Premium (Rs Rs Rs)" },
        ]}
      />
      <Dropdown
        caption="Rating"
        value={String(minRating)}
        onChange={(v) => setMinRating(Number(v))}
        active={minRating > 0}
        options={[
          { value: "0", label: "Any rating" },
          { value: "4", label: "4+ stars" },
          { value: "4.5", label: "4.5+ stars" },
          { value: "4.8", label: "4.8+ stars" },
        ]}
      />
      <Dropdown
        caption="Reviews"
        value={String(minReviews)}
        onChange={(v) => setMinReviews(Number(v))}
        active={minReviews > 0}
        options={[
          { value: "0", label: "Any reviews" },
          { value: "25", label: "25+ reviews" },
          { value: "50", label: "50+ reviews" },
          { value: "80", label: "80+ reviews" },
        ]}
      />
      <Dropdown
        caption="Experience"
        value={String(minExp)}
        onChange={(v) => setMinExp(Number(v))}
        active={minExp > 0}
        options={[
          { value: "0", label: "Any experience" },
          { value: "3", label: "3+ years" },
          { value: "5", label: "5+ years" },
          { value: "10", label: "10+ years" },
        ]}
      />
      <Dropdown
        caption="Verification"
        value={check}
        onChange={setCheck}
        active={!!check}
        options={[{ value: "", label: "Any verification" }, ...checkOptions]}
      />
      <button
        type="button"
        role="switch"
        aria-checked={availableOnly}
        onClick={() => setAvailableOnly((v) => !v)}
        className={cn(
          "flex h-[58px] w-full items-center justify-between gap-3 rounded-xl border px-4 text-left transition",
          availableOnly ? "border-primary bg-mint/60" : "border-line bg-white hover:border-primary/50",
        )}
      >
        <span>
          <span className="block text-[11px] font-bold uppercase tracking-[0.1em] text-muted">Availability</span>
          <span className="block text-[15px] font-semibold text-ink">Available Today</span>
        </span>
        <span className={cn("relative h-6 w-11 shrink-0 rounded-full transition", availableOnly ? "bg-primary" : "bg-line")}>
          <span className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow transition-all", availableOnly ? "left-[22px]" : "left-0.5")} />
        </span>
      </button>
    </div>
  );

  return (
    <>
      <section className="relative overflow-hidden bg-gradient-to-br from-forest via-[#145c32] to-primary text-white max-md:rounded-b-[28px] md:-mt-[84px]">
        <div className="pointer-events-none absolute -left-20 -top-24 size-72 rounded-full bg-brand/25 blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute -bottom-28 -right-16 size-80 rounded-full bg-brand/20 blur-3xl" aria-hidden />
        <div className="container-page relative pb-5 pt-3 text-center md:pb-24 md:pt-[124px]">
          <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-[#86efac] max-md:hidden">KaamSet</p>
          <h1 className="mx-auto mt-2 max-w-3xl text-[24px] max-md:sr-only font-extrabold leading-[1.15] tracking-[-0.02em] md:text-[42px]">
            {activeCategory ? `${activeCategory.name} professionals` : "Find a professional"}
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-[15px] leading-7 text-white/85 max-md:hidden md:text-[17px]">
            Compare ratings and reviews, then book the right one.
          </p>
          <div className="mx-auto flex max-w-3xl flex-col gap-1 rounded-2xl bg-white p-1 md:mt-7 md:gap-2 md:p-2 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.5)] sm:flex-row sm:items-center sm:rounded-full">
            <label className="relative flex-1">
              <span className="sr-only">Search</span>
              <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search a service, name or area"
                className="h-12 w-full rounded-full bg-transparent pl-12 pr-4 text-[15px] text-ink outline-none placeholder:text-muted"
              />
            </label>
            <span className="hidden h-8 w-px bg-line sm:block" aria-hidden />
            <Dropdown
              variant="bare"
              aria-label="City"
              className="h-12 px-3 max-md:hidden sm:w-48"
              align="right"
              icon={<MapPin className="size-5" />}
              value={city}
              onChange={(v) => {
                setCity(v);
                setArea("");
              }}
              options={cityNames}
            />
          </div>
        </div>
      </section>

      {/* Filters card. Phones open the same filters in a sheet from the Filters button. */}
      <div className="container-page relative z-20 -mt-12 max-md:hidden md:-mt-14">
        <div className="rounded-3xl border border-line bg-white p-4 shadow-[0_24px_60px_-30px_rgba(17,43,32,0.45)] md:p-5">
          <div className="flex items-center justify-between gap-3">
            <p className="flex items-center gap-2 text-[16px] font-bold text-ink">
              <SlidersHorizontal className="size-5 text-primary" aria-hidden /> Filters
              {chips.length > 0 && (
                <span className="grid size-6 place-items-center rounded-full bg-primary text-xs font-bold text-white">{chips.length}</span>
              )}
            </p>
            <div className="flex items-center gap-2">
              {chips.length > 0 && (
                <button onClick={clearAll} className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-primary hover:bg-mint">
                  <RotateCcw className="size-3.5" aria-hidden /> Clear All
                </button>
              )}
              <button
                onClick={() => setShowFilters((v) => !v)}
                className="inline-flex h-9 items-center rounded-full border border-line px-4 text-sm font-semibold text-ink sm:hidden"
                aria-expanded={showFilters}
              >
                {showFilters ? "Hide" : "Show"}
              </button>
            </div>
          </div>
          <div className={cn("mt-4 sm:block", showFilters ? "block" : "hidden")}>{filters}</div>
        </div>
      </div>

      <div className="container-page py-5 md:py-8 lg:py-10">
        {/* Phones: services as chips to tap, as in an app */}
        <div className="-mx-5 mb-4 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] md:hidden [&::-webkit-scrollbar]:hidden">
          {[{ slug: "", name: "All" }, ...categories].map((c) => (
            <button
              key={c.slug || "all"}
              type="button"
              onClick={() => setCategory(c.slug)}
              aria-pressed={category === c.slug}
              className={cn(
                "h-9 shrink-0 rounded-full border px-4 text-[14px] font-semibold transition",
                category === c.slug ? "border-primary bg-primary text-white" : "border-line bg-white text-ink active:bg-mint",
              )}
            >
              {c.name}
            </button>
          ))}
        </div>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 max-md:mb-4 max-md:gap-2">
          <p className="text-[15px] text-muted max-md:text-[13px]">
            <span className="font-bold text-ink">{results.length}</span> {results.length === 1 ? "professional" : "professionals"} found
            {sort === "recommended" && homeKm && homeKm.size > 0 && <span> · those near your home first</span>}
          </p>
          <div className="flex items-center gap-2 text-sm max-md:w-full">
            <button
              type="button"
              onClick={() => setShowFilters(true)}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border-2 border-line bg-white px-3.5 font-semibold text-ink md:hidden"
            >
              <SlidersHorizontal className="size-4 text-primary" aria-hidden /> Filters
              {chips.length > 0 && <span className="grid size-5 place-items-center rounded-full bg-primary text-[11px] font-bold text-white">{chips.length}</span>}
            </button>
            <button
              type="button"
              onClick={() => setShowMap((x) => !x)}
              aria-pressed={showMap}
              className={cn(
                "inline-flex h-10 items-center gap-1.5 rounded-full border-2 px-4 font-semibold transition max-md:px-3.5",
                showMap ? "border-primary bg-primary text-white" : "border-line bg-white text-ink hover:border-primary/40",
              )}
            >
              {showMap ? <List className="size-4" aria-hidden /> : <MapIcon className="size-4" aria-hidden />} <span className="max-md:hidden">{showMap ? "Hide" : "Show"}</span> Map
            </button>
            <span className="hidden text-muted sm:inline">Sort by</span>
            <Dropdown
              variant="pill"
              aria-label="Sort by"
              align="right"
              className="w-52 max-md:w-auto max-md:min-w-0 max-md:flex-1"
              value={sort}
              onChange={(v) => changeSort(v as Sort)}
              options={[
                { value: "recommended", label: "Best match" },
                { value: "nearest", label: locating ? "Finding you…" : "Nearest to me" },
                { value: "rating", label: "Highest rated" },
                { value: "reviews", label: "Most reviews" },
                { value: "experience", label: "Most experience" },
                { value: "price", label: "Price, low to high" },
              ]}
            />
          </div>
        </div>

        {nearNote && (
          <p role="status" className="mb-5 rounded-xl bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">{nearNote}</p>
        )}

        {chips.length > 0 && (
          <div className="mb-5 flex flex-wrap items-center gap-2">
            {chips.map((c) => (
              <button
                key={c.label}
                onClick={c.clear}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-mint px-3.5 text-sm font-semibold text-primary transition hover:bg-primary hover:text-white"
              >
                {c.label} <X className="size-3.5" aria-hidden />
              </button>
            ))}
          </div>
        )}

        {showMap && results.length > 0 && (
          <div className="mb-5">
            <VendorsMap vendors={pinned} home={origin ?? (sort === "recommended" ? home : null)} className="h-[360px] md:h-[460px]" />
            <p className="mt-2 flex items-center gap-1.5 text-sm text-muted">
              <MapPin className="size-4 text-primary" aria-hidden />
              {pinned.length === results.length
                ? "Tap a pin to see the professional."
                : `${pinned.length} of ${results.length} professionals have put their shop on the map. Tap a pin to see them.`}
            </p>
          </div>
        )}

        {results.length > 0 ? (
          <div className="space-y-4">
            {results.map((v) => (
              <VendorResultCard key={v.id} v={v} compared={compare.includes(v.id)} onCompare={() => toggleCompare(v.id)} />
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed border-line p-10 text-center">
            <h2 className="text-xl font-bold">No Professionals Match Yet</h2>
            <p className="mx-auto mt-2 max-w-md text-muted">Try another service or remove a filter. You can also post what you need and let professionals send you offers.</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button variant="outline" onClick={clearAll}>Clear Filters</Button>
              <a href="/post-job" className="inline-flex h-12 items-center rounded-xl bg-primary px-5 font-semibold text-white hover:bg-primary-hover">Post Your Need</a>
            </div>
          </div>
        )}

        <p className="mt-6 flex items-center gap-2 text-sm text-muted">
          <BadgeCheck className="size-4 text-primary" aria-hidden /> Price levels are a guide only. You agree the final price with the professional before work starts.
        </p>
      </div>

      {/* Phones: the filters in a sheet from the bottom, as in an app */}
      {showFilters && (
        <div className="fixed inset-0 z-50 flex items-end md:hidden" role="dialog" aria-modal="true" aria-label="Filters">
          <button type="button" aria-label="Close filters" onClick={() => setShowFilters(false)} className="absolute inset-0 bg-ink/50" />
          <div className="relative flex max-h-[88vh] w-full flex-col rounded-t-3xl bg-white pb-[env(safe-area-inset-bottom)]">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <p className="text-[17px] font-extrabold text-ink">Filters</p>
              <div className="flex items-center gap-1">
                {chips.length > 0 && (
                  <button type="button" onClick={clearAll} className="h-9 rounded-full px-3 text-[14px] font-semibold text-primary active:bg-mint">
                    Clear all
                  </button>
                )}
                <button type="button" onClick={() => setShowFilters(false)} aria-label="Close" className="grid size-9 place-items-center rounded-full text-ink active:bg-mint">
                  <X className="size-5" />
                </button>
              </div>
            </div>
            <div className="space-y-3 overflow-y-auto px-4 py-4">
              <Dropdown
                caption="City"
                value={city}
                onChange={(v) => {
                  setCity(v);
                  setArea("");
                }}
                options={cityNames}
              />
              {filters}
            </div>
            <div className="border-t border-line px-4 py-3">
              <button type="button" onClick={() => setShowFilters(false)} className="h-12 w-full rounded-xl bg-primary text-[15px] font-bold text-white active:bg-primary-hover">
                Show {results.length} {results.length === 1 ? "professional" : "professionals"}
              </button>
            </div>
          </div>
        </div>
      )}

      {compare.length > 0 && (
        <div className="fixed inset-x-0 bottom-[calc(84px+env(safe-area-inset-bottom))] z-40 px-3 md:bottom-5">
          <div className="mx-auto flex max-w-3xl items-center gap-3 rounded-2xl border-2 border-primary/30 bg-white p-3 shadow-[0_18px_40px_-14px_rgba(17,43,32,0.5)]">
            <div className="flex -space-x-2">
              {compare.map((id) => {
                const v = vendors.find((x) => x.id === id)!;
                return (
                  <span key={id} className="relative size-10 overflow-hidden rounded-full border-2 border-white bg-mint">
                    <Photo src={unsplash(v.photo, 100)} alt={v.name} fill sizes="40px" className="object-cover" />
                  </span>
                );
              })}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-bold text-ink">{compare.length} of 3 selected</p>
              <p className="truncate text-[13px] text-ink/80">{compareNote || (compare.length < 2 ? "Choose one more to compare." : "Ready to compare.")}</p>
            </div>
            <button type="button" onClick={() => setCompare([])} className="hidden h-10 rounded-lg px-3 text-[14px] font-semibold text-ink/80 hover:bg-gray-100 sm:block">
              Clear
            </button>
            <Link
              href={`/vendors/compare?ids=${compare.join(",")}`}
              aria-disabled={compare.length < 2}
              className={cn(
                "inline-flex h-10 items-center gap-1.5 rounded-lg bg-primary px-4 text-[14px] font-bold text-white transition hover:bg-primary-hover",
                compare.length < 2 && "pointer-events-none opacity-50",
              )}
            >
              Compare <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      )}
    </>
  );
}
