"use client";

import Link from "next/link";
import { CalendarCheck, Heart, Loader2, MapPin, MessageCircle, Star } from "lucide-react";
import { outlineBtn, portalCard, primaryBtn } from "@/components/portal-ui";
import { Verified } from "@/components/ui";
import { useSaved } from "@/lib/saved";
import { cn, unsplash } from "@/lib/utils";
import { Photo } from "@/components/photo";

export function SavedList() {
  const { ready, vendors: list, toggle } = useSaved();

  if (!ready) {
    return (
      <div className="grid min-h-40 place-items-center">
        <Loader2 className="size-6 animate-spin text-primary" aria-label="Loading" />
      </div>
    );
  }

  if (!list.length) {
    return (
      <div className={cn(portalCard, "flex flex-col items-center gap-2 p-10 text-center")}>
        <span className="grid size-12 place-items-center rounded-2xl bg-mint text-primary"><Heart className="size-6" /></span>
        <p className="text-[17px] font-extrabold text-ink">No saved professionals yet</p>
        <p className="max-w-sm text-[14px] text-ink/80">Tap the heart on a professional&apos;s profile to keep them here.</p>
        <Link href="/vendors" className={cn(primaryBtn, "mt-2")}>Find Professionals</Link>
      </div>
    );
  }

  return (
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      {list.map((v) => (
        <article key={v.id} className={cn(portalCard, "flex flex-col p-4")}>
          <div className="flex items-start gap-3">
            <Link href={`/vendors/${v.id}`} className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-mint">
              <Photo src={unsplash(v.photo, 160)} alt={v.name} fill sizes="64px" className="object-cover" />
            </Link>
            <div className="min-w-0 flex-1">
              <Link href={`/vendors/${v.id}`} className="flex items-center gap-1 text-[17px] font-extrabold text-ink hover:text-primary">
                {v.name} {v.checks.length > 1 && <Verified />}
              </Link>
              <p className="text-[13px] text-ink/80">{v.trade}</p>
              <p className="mt-1 flex flex-wrap gap-x-3 text-[13px] text-ink/80">
                <span className="inline-flex items-center gap-1 font-semibold text-ink"><Star className="size-3.5 fill-star text-star" /> {v.rating.toFixed(1)}</span>
                <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" /> {v.area}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => void toggle(v.id)}
              aria-label={`Remove ${v.name} from saved`}
              title="Remove from saved"
              className="grid size-9 shrink-0 place-items-center rounded-lg text-danger transition hover:bg-danger-soft"
            >
              <Heart className="size-5 fill-current" />
            </button>
          </div>
          <p className={cn("mt-3 text-[13px] font-semibold", v.available ? "text-primary" : "text-amber-700")}>
            ● {v.available ? "Taking new work" : "Not taking work now"} · Replies in {v.replyTime}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Link href={`/dashboard/messages?with=${v.id}`} className={outlineBtn}><MessageCircle className="size-4" /> Message</Link>
            <Link href={`/dashboard/book/${v.id}`} className={primaryBtn}><CalendarCheck className="size-4" /> Book</Link>
          </div>
        </article>
      ))}
    </div>
  );
}
