"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  Clock,
  Home,
  MonitorSmartphone,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Star,
  Store,
  X,
} from "lucide-react";
import { CategoryIcon } from "@/components/category-icon";
import { Dropdown } from "@/components/dropdown";
import type { Category } from "@/lib/data";
import { cn, unsplash, plural } from "@/lib/utils";

type Type = "home" | "care" | "work";
type Place = "home" | "shop" | "online";

/** Extra details shown on the services page. */
const details: Record<string, { type: Type; text: string; places: Place[]; sameDay: boolean; rating: number }> = {
  plumbing: { type: "home", text: "Leaks, taps, pipes, geysers and water tanks.", places: ["home"], sameDay: true, rating: 4.8 },
  electrical: { type: "home", text: "Wiring, fans, switches, UPS and fault finding.", places: ["home"], sameDay: true, rating: 4.7 },
  "ac-repair": { type: "home", text: "AC service, gas refill, installation and repair.", places: ["home"], sameDay: true, rating: 4.8 },
  carpentry: { type: "home", text: "Doors, cabinets, furniture repair and fittings.", places: ["home", "shop"], sameDay: false, rating: 4.7 },
  painting: { type: "home", text: "Room, house and wall painting, inside and out.", places: ["home"], sameDay: false, rating: 4.6 },
  cleaning: { type: "care", text: "Home, deep, kitchen, sofa and carpet cleaning.", places: ["home"], sameDay: true, rating: 4.8 },
  beauty: { type: "care", text: "Salon, makeup, bridal and grooming services.", places: ["home", "shop"], sameDay: true, rating: 4.7 },
  mechanic: { type: "care", text: "Car and bike repair, service and breakdowns.", places: ["home", "shop"], sameDay: true, rating: 4.6 },
  transport: { type: "care", text: "House shifting, loaders and drivers on call.", places: ["home"], sameDay: true, rating: 4.5 },
  tutor: { type: "work", text: "Home and online tutors for school and college.", places: ["home", "online"], sameDay: false, rating: 4.8 },
  "it-digital": { type: "work", text: "Websites, computer repair, design and marketing.", places: ["online", "shop"], sameDay: false, rating: 4.6 },
  events: { type: "work", text: "Photographers, decorators, catering and sound.", places: ["home", "shop"], sameDay: false, rating: 4.7 },
  professional: { type: "work", text: "Accountants, lawyers, consultants and tax help.", places: ["online", "shop"], sameDay: false, rating: 4.6 },
};

const types: { id: Type | "all"; label: string }[] = [
  { id: "all", label: "All services" },
  { id: "home", label: "Home repair" },
  { id: "care", label: "Care and travel" },
  { id: "work", label: "Learning and work" },
];

const places: { id: Place; label: string; icon: React.ElementType }[] = [
  { id: "home", label: "At your home", icon: Home },
  { id: "shop", label: "At their shop", icon: Store },
  { id: "online", label: "Online", icon: MonitorSmartphone },
];

const ratings = [0, 4.5, 4.7];

const sorts = {
  popular: "Most professionals",
  rating: "Highest rated",
  name: "Name, A to Z",
} as const;
type Sort = keyof typeof sorts;

export function ServicesExplorer({ categories }: { categories: Category[] }) {
  const [q, setQ] = useState("");
  const [type, setType] = useState<Type | "all">("all");
  const [where, setWhere] = useState<Place[]>([]);
  const [sameDay, setSameDay] = useState(false);
  const [minRating, setMinRating] = useState(0);
  const [sort, setSort] = useState<Sort>("popular");
  const [panel, setPanel] = useState(false);

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    const out = categories.filter((c) => {
      const d = details[c.slug];
      if (!d) return true;
      if (term && !`${c.name} ${d.text}`.toLowerCase().includes(term)) return false;
      if (type !== "all" && d.type !== type) return false;
      if (where.length && !where.some((p) => d.places.includes(p))) return false;
      if (sameDay && !d.sameDay) return false;
      if (d.rating < minRating) return false;
      return true;
    });
    return out.sort((a, b) =>
      sort === "name"
        ? a.name.localeCompare(b.name)
        : sort === "rating"
          ? (details[b.slug]?.rating ?? 0) - (details[a.slug]?.rating ?? 0)
          : b.vendors - a.vendors,
    );
  }, [categories, q, type, where, sameDay, minRating, sort]);

  const countFor = (t: Type | "all") =>
    t === "all" ? categories.length : categories.filter((c) => details[c.slug]?.type === t).length;

  const active = (type !== "all" ? 1 : 0) + where.length + (sameDay ? 1 : 0) + (minRating ? 1 : 0) + (q ? 1 : 0);

  const reset = () => {
    setQ("");
    setType("all");
    setWhere([]);
    setSameDay(false);
    setMinRating(0);
  };

  const togglePlace = (p: Place) => setWhere((w) => (w.includes(p) ? w.filter((x) => x !== p) : [...w, p]));

  const filters = (
    <div className="space-y-7">
      <FilterBlock title="Service type">
        <div className="space-y-1">
          {types.map((t) => (
            <button
              key={t.id}
              onClick={() => setType(t.id)}
              className={cn(
                "flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-[15px] font-semibold transition",
                type === t.id ? "bg-primary text-white" : "text-ink hover:bg-mint",
              )}
            >
              {t.label}
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-xs font-bold",
                  type === t.id ? "bg-white/20 text-white" : "bg-[#eef3f0] text-muted",
                )}
              >
                {countFor(t.id)}
              </span>
            </button>
          ))}
        </div>
      </FilterBlock>

      <FilterBlock title="Where the work happens">
        <div className="space-y-2">
          {places.map(({ id, label, icon: Icon }) => {
            const on = where.includes(id);
            return (
              <label
                key={id}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 text-[15px] font-medium transition",
                  on ? "border-primary bg-mint text-primary" : "border-line text-ink hover:border-primary/40",
                )}
              >
                <input type="checkbox" checked={on} onChange={() => togglePlace(id)} className="size-4 accent-[#15803d]" />
                <Icon className="size-4" aria-hidden />
                {label}
              </label>
            );
          })}
        </div>
      </FilterBlock>

      <FilterBlock title="Availability">
        <button
          role="switch"
          aria-checked={sameDay}
          onClick={() => setSameDay((v) => !v)}
          className="flex w-full items-center justify-between gap-3 rounded-xl border border-line px-3 py-2.5 text-left text-[15px] font-medium text-ink transition hover:border-primary/40"
        >
          <span className="flex items-center gap-3">
            <Clock className="size-4 text-primary" aria-hidden /> Same-day Visit
          </span>
          <span className={cn("relative h-6 w-11 rounded-full transition", sameDay ? "bg-primary" : "bg-line")}>
            <span
              className={cn(
                "absolute top-0.5 size-5 rounded-full bg-white shadow transition-all",
                sameDay ? "left-[22px]" : "left-0.5",
              )}
            />
          </span>
        </button>
      </FilterBlock>

      <FilterBlock title="Customer rating">
        <div className="grid grid-cols-3 gap-2">
          {ratings.map((r) => (
            <button
              key={r}
              onClick={() => setMinRating(r)}
              className={cn(
                "inline-flex items-center justify-center gap-1 rounded-xl border py-2.5 text-sm font-semibold transition",
                minRating === r ? "border-primary bg-primary text-white" : "border-line text-ink hover:border-primary/40",
              )}
            >
              {r ? (
                <>
                  <Star className={cn("size-3.5", minRating === r ? "fill-white" : "fill-star text-star")} aria-hidden />
                  {r}+
                </>
              ) : (
                "Any"
              )}
            </button>
          ))}
        </div>
      </FilterBlock>

      {active > 0 && (
        <button
          onClick={reset}
          className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
        >
          <RotateCcw className="size-4" aria-hidden /> Clear All Filters
        </button>
      )}
    </div>
  );

  return (
    <div className="container-page py-5 md:py-14">
      <div className="grid gap-8 lg:grid-cols-[280px_1fr] lg:gap-10">
        {/* Filters */}
        <aside className={cn("lg:block", panel ? "block" : "hidden")}>
          <div className="rounded-3xl border border-line bg-white p-5 lg:sticky lg:top-28">
            <div className="mb-6 flex items-center justify-between">
              <p className="flex items-center gap-2 text-lg font-bold text-ink">
                <SlidersHorizontal className="size-5 text-primary" aria-hidden /> Filters
              </p>
              <button onClick={() => setPanel(false)} className="rounded-full p-1.5 text-muted hover:bg-mint lg:hidden" aria-label="Close filters">
                <X className="size-5" />
              </button>
            </div>
            {filters}
          </div>
        </aside>

        {/* Results */}
        <div className="min-w-0">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <label className="relative flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted" aria-hidden />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search a service, e.g. AC repair"
                className="h-12 w-full rounded-full border border-line bg-white pl-12 pr-4 text-[15px] text-ink outline-none transition placeholder:text-muted focus:border-primary focus:ring-4 focus:ring-primary/10"
                aria-label="Search services"
              />
            </label>
            <div className="flex gap-3">
              <button
                onClick={() => setPanel((v) => !v)}
                className="inline-flex h-12 items-center gap-2 rounded-full border border-line bg-white px-5 text-[15px] font-semibold text-ink lg:hidden"
              >
                <SlidersHorizontal className="size-4" aria-hidden /> Filters
                {active > 0 && <span className="grid size-5 place-items-center rounded-full bg-primary text-xs text-white">{active}</span>}
              </button>
              <Dropdown
                variant="pill"
                aria-label="Sort services"
                align="right"
                className="min-w-0 flex-1 sm:w-60 sm:flex-none [&>button]:h-12"
                value={sort}
                onChange={(v) => setSort(v as Sort)}
                options={Object.entries(sorts).map(([k, v]) => ({ value: k, label: `Sort: ${v}` }))}
              />
            </div>
          </div>

          <p className="mt-5 text-[15px] text-muted">
            Showing <span className="font-bold text-ink">{list.length}</span> of {categories.length} services
          </p>

          {list.length ? (
            <div className="mt-4 grid grid-cols-2 gap-3 sm:mt-5 sm:gap-5 xl:grid-cols-3">
              {list.map((c) => (
                <ServiceCard key={c.slug} c={c} />
              ))}
            </div>
          ) : (
            <div className="mt-5 rounded-3xl border border-dashed border-line bg-white px-6 py-16 text-center">
              <p className="text-lg font-bold text-ink">No services match your filters</p>
              <p className="mt-2 text-muted">Try a different word or clear some filters.</p>
              <button
                onClick={reset}
                className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-primary px-6 font-semibold text-white hover:bg-primary-hover"
              >
                <RotateCcw className="size-4" aria-hidden /> Clear All Filters
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function FilterBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-3 text-xs font-bold uppercase tracking-[0.12em] text-muted">{title}</p>
      {children}
    </div>
  );
}

function ServiceCard({ c }: { c: Category }) {
  const d = details[c.slug];
  return (
    <Link
      href={`/vendors?category=${c.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-white transition sm:rounded-3xl duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-[0_18px_40px_-18px_rgba(17,43,32,0.35)]"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-mint sm:aspect-[16/10]">
        <Image
          src={unsplash(c.image, 700)}
          alt={c.name}
          fill
          sizes="(max-width: 1280px) 50vw, 33vw"
          className="object-cover transition duration-500 group-hover:scale-105"
        />
      </div>
      <div className="flex flex-1 flex-col p-3 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <h3 className="flex items-center gap-2.5 text-[15px] font-bold leading-tight text-ink sm:text-lg">
            <span className="grid size-9 place-items-center max-sm:hidden rounded-xl bg-mint text-primary">
              <CategoryIcon name={c.icon} className="size-[18px]" />
            </span>
            {c.name}
          </h3>
          {d && (
            <span className="inline-flex items-center gap-1 text-sm font-bold text-ink max-sm:hidden">
              <Star className="size-4 fill-star text-star" aria-hidden /> {d.rating}
            </span>
          )}
        </div>
        {d && <p className="mt-2 text-[15px] leading-6 text-muted max-sm:hidden">{d.text}</p>}
        <p className="mt-1 text-[13px] font-semibold text-muted sm:mt-2 sm:text-sm sm:text-ink">{plural(c.vendors, "professional")}</p>
        {d && (
          <div className="mt-4 flex flex-wrap gap-1.5 max-sm:hidden">
            {d.sameDay && (
              <span className="inline-flex items-center gap-1 rounded-full bg-mint px-2.5 py-1 text-xs font-bold text-primary">
                <Clock className="size-3.5" aria-hidden /> Same day
              </span>
            )}
            {d.places.map((p) => (
              <span key={p} className="rounded-full bg-[#eef3f0] px-2.5 py-1 text-xs font-semibold text-ink/80">
                {places.find((x) => x.id === p)?.label}
              </span>
            ))}
          </div>
        )}
        <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-[15px] font-bold text-primary max-sm:hidden">
          View professionals <ArrowRight className="size-4 transition group-hover:translate-x-1" aria-hidden />
        </span>
      </div>
    </Link>
  );
}
