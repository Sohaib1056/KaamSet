import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, MapPin, Store, UserRound } from "lucide-react";
import type { Category, Vendor } from "@/lib/data";
import { cn, unsplash } from "@/lib/utils";
import { Rating, Verified } from "./ui";
import { Photo } from "./photo";

export function CategoryCard({ c }: { c: Category }) {
  return (
    <Link href={`/vendors?category=${c.slug}`} className="group block">
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-mint">
        <Image
          src={unsplash(c.image, 600)}
          alt={c.name}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
          className="object-cover transition duration-500 group-hover:scale-105"
        />
      </div>
      <div className="mt-3 flex items-center justify-between">
        <span className="font-semibold text-ink">{c.name}</span>
        <ArrowRight className="size-5 text-primary transition group-hover:translate-x-1" aria-hidden />
      </div>
    </Link>
  );
}

/** Compact horizontal card, as in the brand guide ("Top professionals nearby"). */
export function VendorCard({ v }: { v: Vendor }) {
  return (
    <Link
      href={`/vendors/${v.id}`}
      className="group flex gap-4 rounded-2xl border border-line bg-white p-3 transition hover:border-primary/40 hover:shadow-lg hover:shadow-ink/5"
    >
      <div className="relative size-24 shrink-0 overflow-hidden rounded-xl bg-mint sm:size-28">
        <Photo src={unsplash(v.photo, 300)} alt={v.name} fill sizes="112px" className="object-cover" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-1">
          <span className="truncate font-bold text-ink">{v.name}</span>
          {v.checks.length > 1 && <Verified className="shrink-0" />}
        </div>
        <span className="flex flex-wrap items-center gap-1.5 text-sm text-muted">{v.trade} <AccountTypeTag business={v.business} /></span>
        <span className="mt-0.5 flex items-center gap-1 text-sm text-muted">
          <MapPin className="size-3.5" aria-hidden /> {v.area}{v.distanceKm !== undefined && ` · ${v.distanceKm} km`}
        </span>
        <Rating value={v.rating} count={v.reviews} className="mt-1" />
      </div>
      <div className="hidden shrink-0 flex-col justify-between border-l border-line pl-4 sm:flex">
        <div>
          <span className="block text-xs text-muted">Replies in</span>
          <span className="font-bold text-ink">{v.replyTime}</span>
        </div>
        <span className="inline-flex items-center gap-1 text-sm font-semibold text-primary">
          Book visit <ArrowRight className="size-4" aria-hidden />
        </span>
      </div>
    </Link>
  );
}

/** "Business" (a shop, team or company) or "Individual" (works on their own), as the vendor chose on their profile. */
export function AccountTypeTag({ business, className }: { business?: string | null; className?: string }) {
  const Icon = business ? Store : UserRound;
  return (
    <span
      title={business ? "A shop, team or company" : "Works on their own"}
      className={cn("inline-flex items-center gap-1 rounded-full border border-line bg-white px-2 py-0.5 text-xs font-semibold text-ink", className)}
    >
      <Icon className="size-3.5" aria-hidden /> {business ? "Business" : "Individual"}
    </span>
  );
}

/** Larger card for search results. */
export function VendorResultCard({ v, compared, onCompare }: { v: Vendor; compared?: boolean; onCompare?: () => void }) {
  // Phones: photo beside the details, actions underneath, as in an app list.
  return (
    <article className="grid grid-cols-[84px_minmax(0,1fr)] gap-x-3 gap-y-3 rounded-2xl border border-line bg-white p-3 transition hover:shadow-lg hover:shadow-ink/5 sm:flex sm:gap-4 sm:p-4">
      <Link href={`/vendors/${v.id}`} className="relative size-[84px] shrink-0 overflow-hidden rounded-xl bg-mint sm:size-36">
        <Photo src={unsplash(v.photo, 400)} alt={v.name} fill sizes="(max-width: 640px) 84px, 144px" className="object-cover" />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex flex-wrap items-center gap-1">
          <Link href={`/vendors/${v.id}`} className="text-[16px] font-bold text-ink hover:text-primary sm:text-lg">{v.name}</Link>
          {v.checks.length > 1 && <Verified />}
        </div>
        <span className="flex flex-wrap items-center gap-2 text-[14px] text-muted sm:text-base">{v.trade}{v.business ? ` · ${v.business}` : ""} <AccountTypeTag business={v.business} /></span>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
          <Rating value={v.rating} count={v.reviews} />
          <span className="inline-flex items-center gap-1"><MapPin className="size-4" aria-hidden /> {v.area}{v.distanceKm !== undefined && ` · ${v.distanceKm} km away`}</span>
          <span>{v.experience} years experience</span>
        </div>
        {/* Phones: availability here, so the buttons below have room */}
        <span className={cn("mt-1.5 inline-flex items-center gap-1.5 text-[12px] font-semibold sm:hidden", v.available ? "text-primary" : "text-amber-700")}>
          <span className={cn("size-2 rounded-full", v.available ? "bg-brand" : "bg-warning")} aria-hidden />
          {v.available ? "Available today" : "Busy today"} · replies in {v.replyTime}
        </span>
        <div className="mt-3 flex flex-wrap gap-2 max-sm:hidden">
          {v.checks.map((c) => (
            <span key={c} className="rounded-full bg-mint px-2.5 py-1 text-xs font-semibold text-primary">{c}</span>
          ))}
        </div>
      </div>
      <div className="col-span-2 flex items-center justify-between gap-3 border-t border-line pt-3 sm:w-40 sm:flex-col sm:items-stretch sm:justify-center sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
        <div className="max-sm:hidden">
          {v.available ? (
            <span className="mb-1 inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
              <span className="size-2 rounded-full bg-brand" aria-hidden /> Available today
            </span>
          ) : (
            <span className="mb-1 inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
              <span className="size-2 rounded-full bg-warning" aria-hidden /> Busy today
            </span>
          )}
          <span className="block text-xs text-muted">Replies in {v.replyTime}</span>
        </div>
        {onCompare && (
          <button
            type="button"
            onClick={onCompare}
            aria-pressed={compared}
            className={cn(
              "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border-2 px-3 text-sm font-semibold transition max-sm:h-11 max-sm:flex-1 max-sm:rounded-xl",
              compared ? "border-primary bg-mint text-primary" : "border-line text-ink hover:border-primary/50",
            )}
          >
            <span className={cn("grid size-4 place-items-center rounded border-2", compared ? "border-primary bg-primary text-white" : "border-ink/40")}>
              {compared && <Check className="size-3" strokeWidth={3} />}
            </span>
            Compare
          </button>
        )}
        <Link
          href={`/vendors/${v.id}#book`}
          className="inline-flex h-11 items-center justify-center whitespace-nowrap rounded-xl bg-primary px-5 font-semibold text-white hover:bg-primary-hover max-sm:flex-1 sm:h-12"
        >
          Book Visit
        </Link>
      </div>
    </article>
  );
}
