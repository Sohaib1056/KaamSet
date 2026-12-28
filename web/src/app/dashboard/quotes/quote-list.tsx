"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { CalendarCheck, CalendarDays, Eye, FileText, MapPin, MessageCircle } from "lucide-react";
import { Popup, QuickMessage } from "@/components/quote-popup";
import { LoadState, outlineBtn, portalCard, primaryBtn } from "@/components/portal-ui";
import { whenLabel } from "@/lib/bookings";
import { quoteStateLabel, type CustomerQuote, type QuoteState } from "@/lib/quotes";
import { useRealtime } from "@/lib/realtime";
import { useApi } from "@/lib/use-api";
import { cn, formatPKR, unsplash } from "@/lib/utils";

const tone: Record<QuoteState, string> = {
  new: "bg-amber-50 text-amber-800",
  replied: "bg-mint text-primary",
  declined: "bg-gray-100 text-ink/80",
};

export function QuoteList() {
  const { data, error, reload } = useApi<CustomerQuote[]>("/quotes");
  const [openId, setOpenId] = useState<number | null>(null);
  // Reload when the other side changes something (a new notice arrives).
  useRealtime("notification:new", reload);
  if (!data) return <LoadState error={error} onRetry={reload} />;

  if (!data.length) {
    return (
      <div className={cn(portalCard, "flex flex-col items-center gap-2 p-10 text-center")}>
        <span className="grid size-12 place-items-center rounded-2xl bg-mint text-primary"><FileText className="size-6" /></span>
        <p className="text-[17px] font-extrabold text-ink">No quotations yet</p>
        <p className="max-w-sm text-[14px] text-ink/80">Open a professional&apos;s profile and tap Get quotation to ask for a rough price.</p>
        <Link href="/vendors" className={cn(primaryBtn, "mt-2")}>Find Professionals</Link>
      </div>
    );
  }

  const shown = data.find((q) => q.id === openId);
  return (
    <div className="space-y-3">
      {shown && <QuoteDetails q={shown} onClose={() => setOpenId(null)} />}
      {data.map((q) => {
        const first = q.vendor.name.split(" ")[0];
        return (
          <article key={q.id} className={cn(portalCard, "px-4 py-3 transition hover:border-primary/40")}>
            <button type="button" onClick={() => setOpenId(q.id)} className="flex w-full items-start gap-3 text-left">
              <span className="relative size-12 shrink-0 overflow-hidden rounded-xl bg-mint">
                {q.vendor.photo && <Image src={unsplash(q.vendor.photo, 120)} alt="" fill sizes="48px" className="object-cover" />}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-[16px] font-extrabold text-ink">{q.service?.title ?? "General work"}</h3>
                  <span className={cn("rounded-full px-2.5 py-0.5 text-[12px] font-bold", tone[q.state])}>{quoteStateLabel[q.state]}</span>
                </div>
                <p className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[13px] text-ink/80">
                  <span className="font-semibold text-ink">{q.vendor.name}</span>
                  <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" /> {q.area}</span>
                  <span className="inline-flex items-center gap-1"><CalendarDays className="size-3.5" /> {q.whenNeeded}</span>
                  <span>{q.ref} · Sent {whenLabel(q.createdAt)}</span>
                </p>
                <p className="mt-1 line-clamp-1 break-words text-[14px] text-ink/85">{q.details}</p>
              </div>
            </button>

            {q.reply && (
              <button type="button" onClick={() => setOpenId(q.id)} className="mt-2 flex w-full flex-wrap items-baseline gap-x-2 rounded-lg border-l-4 border-primary bg-mint/50 px-3 py-1.5 text-left hover:bg-mint/70">
                <span className="text-[12px] font-bold uppercase tracking-wide text-primary">{first}&apos;s price</span>
                <span className="text-[15px] font-extrabold text-ink">{formatPKR(q.reply.from)} to {formatPKR(q.reply.to)}</span>
                <span className="min-w-0 flex-1 truncate text-[14px] text-ink/85">{q.reply.message}</span>
                <span className="text-[13px] font-bold text-primary">Read all →</span>
              </button>
            )}
            {q.state === "declined" && (
              <p className="mt-2 rounded-lg bg-gray-50 px-3 py-1.5 text-[14px] text-ink/85">
                {first} could not take this work{q.declineReason ? `: ${q.declineReason}` : "."} Try another professional.
              </p>
            )}

            <div className="mt-2 flex flex-wrap gap-2 [&>*]:h-9 [&>*]:px-3">
              <button type="button" onClick={() => setOpenId(q.id)} className={outlineBtn}><Eye className="size-4" /> View Details</button>
              {q.state === "replied" && (
                <Link href={`/dashboard/book/${q.vendor.id}`} className={primaryBtn}><CalendarCheck className="size-4" /> Book a Visit</Link>
              )}
              <Link href={`/dashboard/messages?with=${q.vendor.id}`} className={outlineBtn}><MessageCircle className="size-4" /> Message {first}</Link>
            </div>
          </article>
        );
      })}
    </div>
  );
}

/** The whole request and reply in a pop-up, with a box to message the professional. */
function QuoteDetails({ q, onClose }: { q: CustomerQuote; onClose: () => void }) {
  const first = q.vendor.name.split(" ")[0];
  return (
    <Popup title={`${q.service?.title ?? "General work"} · ${q.ref}`} onClose={onClose}>
      <div className="flex items-center gap-3">
        <span className="relative size-14 shrink-0 overflow-hidden rounded-2xl bg-mint">
          {q.vendor.photo && <Image src={unsplash(q.vendor.photo, 160)} alt="" fill sizes="56px" className="object-cover" />}
        </span>
        <div className="min-w-0 flex-1">
          <Link href={`/vendors/${q.vendor.id}`} className="text-[16px] font-extrabold text-ink hover:text-primary">{q.vendor.name}</Link>
          <p className="text-[13px] text-ink/75">{q.vendor.trade}</p>
        </div>
        <span className={cn("rounded-full px-2.5 py-0.5 text-[12px] font-bold", tone[q.state])}>{quoteStateLabel[q.state]}</span>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-2 text-[13px] sm:grid-cols-3">
        <Info label="Area" value={q.area} />
        <Info label="When" value={q.whenNeeded} />
        <Info label="Sent" value={whenLabel(q.createdAt)} />
      </dl>

      <p className="mt-4 text-[12px] font-bold uppercase tracking-wide text-ink/60">What you asked</p>
      <p className="mt-1 whitespace-pre-line break-words rounded-xl bg-gray-50 p-3 text-[14px] leading-6 text-ink">{q.details}</p>
      {q.photos.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {q.photos.map((url) => (
            <a key={url} href={url} target="_blank" rel="noreferrer" className="relative size-20 overflow-hidden rounded-xl border-2 border-line bg-mint">
              <Image src={url} alt="Your photo" fill sizes="80px" unoptimized className="object-cover" />
            </a>
          ))}
        </div>
      )}

      {q.reply ? (
        <div className="mt-4 rounded-2xl border-2 border-primary/25 bg-mint/50 p-4">
          <p className="text-[12px] font-bold uppercase tracking-wide text-primary">{first}&apos;s reply · {whenLabel(q.reply.at)}</p>
          <p className="mt-1 text-[22px] font-extrabold tracking-tight text-ink">{formatPKR(q.reply.from)} to {formatPKR(q.reply.to)}</p>
          <p className="mt-2 whitespace-pre-line break-words text-[15px] leading-6 text-ink">{q.reply.message}</p>
          {q.reply.needsVisit && <p className="mt-2 text-[13px] font-semibold text-ink/80">{first} needs to see the work before giving the final price.</p>}
        </div>
      ) : q.state === "declined" ? (
        <p className="mt-4 rounded-xl bg-gray-50 p-3 text-[14px] text-ink/85">{first} could not take this work{q.declineReason ? `: ${q.declineReason}` : "."}</p>
      ) : (
        <p className="mt-4 rounded-xl bg-amber-50 p-3 text-[14px] text-amber-900">{first} has not replied yet. You will get a notice when they do.</p>
      )}

      {q.state === "replied" && (
        <Link href={`/dashboard/book/${q.vendor.id}`} className={cn(primaryBtn, "mt-4 w-full")}><CalendarCheck className="size-4" /> Book a Visit with {first}</Link>
      )}
      <div className="mt-4">
        <QuickMessage open={{ vendor: q.vendor.id }} to={first} chatHref={`/dashboard/messages?with=${q.vendor.id}`} />
      </div>
    </Popup>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-gray-50 px-3 py-2">
      <dt className="text-[12px] font-semibold text-ink/60">{label}</dt>
      <dd className="truncate font-bold text-ink">{value}</dd>
    </div>
  );
}
