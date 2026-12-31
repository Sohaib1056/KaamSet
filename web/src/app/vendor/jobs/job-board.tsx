"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { CalendarDays, Check, CircleCheck, Clock, Hourglass, Loader2, MapPin, Send, Users, X } from "lucide-react";
import { LoadState, outlineBtn, PlanLock, portalCard, primaryBtn } from "@/components/portal-ui";
import { Popup } from "@/components/quote-popup";
import { api, ApiError } from "@/lib/api";
import { whenLabel } from "@/lib/bookings";
import { startOptions, type BoardJob, type JobBoard as Board } from "@/lib/job-posts";
import { useRealtime } from "@/lib/realtime";
import { useApi } from "@/lib/use-api";
import { cn, formatPKR, showFirstError } from "@/lib/utils";

type Tab = "near" | "sent";
type OfferBody = { message: string; estimateFrom: number | null; estimateTo: number | null; canStart: string };

export function JobBoard() {
  const { data, setData, error, reload } = useApi<Board>("/vendor/job-board");
  // Reload when the other side changes something (a new notice arrives).
  useRealtime("notification:new", reload);
  if (!data) return <LoadState error={error} onRetry={reload} />;
  return <Jobs board={data} onSent={(job) => setData((b) => b && { ...b, jobs: b.jobs.map((j) => (j.id === job.id ? job : j)) })} />;
}

function Jobs({ board, onSent }: { board: Board; onSent: (job: BoardJob) => void }) {
  const [tab, setTab] = useState<Tab>("near");
  const [skipped, setSkipped] = useState<number[]>([]);
  const [open, setOpen] = useState<number | null>(null);
  const [notice, setNotice] = useState("");
  const [onlyMine, setOnlyMine] = useState(false);

  const near = board.jobs.filter((j) => !j.myOffer && j.status === "open" && !skipped.includes(j.id) && (!onlyMine || j.myWork));
  const mine = board.jobs.filter((j) => j.myOffer);
  const list = tab === "near" ? near : mine;
  const shown = board.jobs.find((j) => j.id === open);

  return (
    <div className="space-y-4">
      {board.locked && <PlanLock plan="Verified" text="You can see what customers near you need. Sending offers to customers is part of the Verified and Featured plans." />}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div role="tablist" aria-label="Customer needs" className="flex gap-1 rounded-xl bg-gray-100 p-1 max-sm:rounded-full max-sm:bg-white max-sm:ring-1 max-sm:ring-line max-sm:[&>button]:flex-1 max-sm:[&>button]:justify-center max-sm:[&>button]:rounded-full">
          {(
            [
              ["near", "In your city", near.length],
              ["sent", "My offers", mine.length],
            ] as [Tab, string, number][]
          ).map(([k, l, n]) => (
            <button
              key={k}
              role="tab"
              type="button"
              aria-selected={tab === k}
              onClick={() => setTab(k)}
              className={cn("inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-[14px] font-bold", tab === k ? "bg-white text-primary shadow-sm" : "text-ink/80")}
            >
              {l} <span className="rounded-full bg-gray-200/80 px-1.5 text-[12px] text-ink">{n}</span>
            </button>
          ))}
        </div>
        {tab === "near" ? (
          <label className="inline-flex items-center gap-2 text-[14px] font-semibold text-ink">
            <input type="checkbox" checked={onlyMine} onChange={(e) => setOnlyMine(e.target.checked)} className="size-4 accent-primary" />
            Only my kind of work
          </label>
        ) : (
          <p className="text-[13px] text-ink/80">
            Needs from your city. <Link href="/vendor/profile" className="font-bold text-primary hover:underline">Change areas</Link>
          </p>
        )}
      </div>

      {notice && (
        <p role="status" className="flex items-center gap-2 rounded-xl border-2 border-primary/30 bg-mint px-4 py-3 text-[14px] font-semibold text-ink">
          <CircleCheck className="size-5 shrink-0 text-primary" /> {notice}
          <button type="button" onClick={() => setNotice("")} aria-label="Close" className="ml-auto grid size-7 place-items-center rounded-md hover:bg-white"><X className="size-4" /></button>
        </p>
      )}

      {list.length === 0 && (
        <div className={cn(portalCard, "p-8 text-center")}>
          <p className="text-[17px] font-extrabold text-ink">{tab === "near" ? "Nothing new right now" : "You have not sent any offers yet"}</p>
          <p className="text-[14px] text-ink/80">{tab === "near" ? "When customers in your city post what they need, it shows here." : "Open In your city and send your first offer."}</p>
        </div>
      )}

      {shown && (
        <JobDetails
          j={shown}
          locked={board.locked}
          onClose={() => setOpen(null)}
          onSkip={() => { setSkipped((s) => [...s, shown.id]); setOpen(null); }}
          onSend={async (body) => {
            onSent(await api<BoardJob>(`/vendor/job-board/${shown.id}/offer`, { method: "POST", body }));
            setOpen(null);
            setNotice(`Offer sent. ${shown.customer} can now see it and choose.`);
          }}
        />
      )}

      <div className="space-y-2.5">
        {list.map((j) => {
          const mine = j.myOffer;
          return (
            <button
              key={j.id}
              type="button"
              onClick={() => setOpen(j.id)}
              className={cn(portalCard, "block w-full px-4 py-3 text-left transition hover:border-primary/40 max-lg:border max-lg:border-line max-lg:active:bg-mint/40", mine?.status === "accepted" && "border-primary/50")}
            >
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <h3 className="text-[16px] font-extrabold leading-snug text-ink first-letter:uppercase">{j.title}</h3>
                <span className={cn("rounded-full px-2 py-0.5 text-[12px] font-bold", j.myWork ? "bg-mint text-primary" : "bg-gray-100 text-ink/75")}>{j.category.name}{j.myWork && " · Your work"}</span>
                {mine && <OfferBadge status={mine.status} />}
                <span className="ml-auto text-[15px] font-extrabold text-ink max-sm:hidden">{j.budget ? `About ${formatPKR(j.budget)}` : <span className="text-[13px] font-semibold text-ink/60">No budget given</span>}</span>
              </div>
              <p className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[13px] text-ink/80">
                <span className="font-semibold text-ink">{j.customer}</span>
                <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" /> {j.area}{j.distanceKm !== null && ` · ${j.distanceKm} km`}</span>
                <span className="inline-flex items-center gap-1"><CalendarDays className="size-3.5" /> {j.whenNeeded}</span>
                <span className="inline-flex items-center gap-1"><Clock className="size-3.5" /> {whenLabel(j.createdAt)}</span>
                <span className="inline-flex items-center gap-1"><Users className="size-3.5" /> {j.offers} offer{j.offers === 1 ? "" : "s"}</span>
              </p>
              <p className="mt-1 flex items-center gap-2 text-[14px] text-ink/85">
                <span className="min-w-0 flex-1 truncate max-sm:line-clamp-2 max-sm:whitespace-normal">{mine ? <>Your offer: {mine.message}</> : j.details}</span>
                <span className="shrink-0 text-[13px] font-bold text-primary max-sm:hidden">{mine ? "View" : "View & Send Offer"} →</span>
              </p>
              {/* Phones: the price and the action at the bottom of the card */}
              <span className="mt-3 flex items-center justify-between gap-3 border-t border-line pt-2.5 sm:hidden">
                <span className="text-[15px] font-extrabold text-ink">{j.budget ? `About ${formatPKR(j.budget)}` : <span className="text-[13px] font-semibold text-ink/60">No budget given</span>}</span>
                <span className="inline-flex h-9 shrink-0 items-center rounded-full bg-primary px-4 text-[13px] font-bold text-white">{mine ? "View" : "Send Offer"}</span>
              </span>

            </button>
          );
        })}
      </div>
    </div>
  );
}

function OfferBadge({ status }: { status: NonNullable<BoardJob["myOffer"]>["status"] }) {
  if (status === "accepted") return <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[12px] font-bold text-white"><Check className="size-3.5" /> Customer chose you</span>;
  if (status === "not_chosen") return <span className="rounded-full bg-gray-200 px-2 py-0.5 text-[12px] font-bold text-ink/80">Not chosen</span>;
  return <span className="inline-flex items-center gap-1 rounded-full bg-warning-soft px-2 py-0.5 text-[12px] font-bold text-amber-800"><Hourglass className="size-3.5" /> Waiting for the customer</span>;
}

/** The whole need in a pop-up: details, photos, and the offer form or the offer already sent. */
function JobDetails({ j, locked, onClose, onSkip, onSend }: { j: BoardJob; locked: boolean; onClose: () => void; onSkip: () => void; onSend: (o: OfferBody) => Promise<void> }) {
  const mine = j.myOffer;
  const facts: [string, string][] = [
    ["Customer", j.customer],
    ["Area", j.distanceKm !== null ? `${j.area} · ${j.distanceKm} km` : j.area],
    ["When", j.whenNeeded],
    ["Budget", j.budget ? `About ${formatPKR(j.budget)}` : "Not given"],
    ["Posted", whenLabel(j.createdAt)],
    ["Offers so far", String(j.offers)],
  ];
  return (
    <Popup title={`${j.title} · ${j.ref}`} onClose={onClose}>
      <span className={cn("rounded-full px-2.5 py-0.5 text-[12px] font-bold", j.myWork ? "bg-mint text-primary" : "bg-gray-100 text-ink/75")}>{j.category.name}{j.myWork && " · Your work"}</span>
      <dl className="mt-3 grid grid-cols-2 gap-2 text-[13px] sm:grid-cols-3">
        {facts.map(([label, value]) => (
          <div key={label} className="rounded-lg bg-gray-50 px-3 py-2">
            <dt className="text-[12px] font-semibold text-ink/60">{label}</dt>
            <dd className="truncate font-bold text-ink">{value}</dd>
          </div>
        ))}
      </dl>

      <p className="mt-4 text-[12px] font-bold uppercase tracking-wide text-ink/60">What {j.customer} needs</p>
      <p className="mt-1 whitespace-pre-line break-words rounded-xl bg-gray-50 p-3 text-[14px] leading-6 text-ink first-letter:uppercase">{j.details}</p>
      {j.photos.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {j.photos.map((url) => (
            <a key={url} href={url} target="_blank" rel="noreferrer" className="relative size-20 overflow-hidden rounded-xl border-2 border-line bg-mint">
              <Image src={url} alt="Photo from the customer" fill sizes="80px" unoptimized className="object-cover" />
            </a>
          ))}
        </div>
      )}

      {mine ? (
        <div className={cn("mt-4 rounded-2xl border-2 p-4", mine.status === "accepted" ? "border-primary/40 bg-mint" : "border-line bg-gray-50")}>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[14px] font-extrabold text-ink">Your offer</p>
            <OfferBadge status={mine.status} />
            <span className="text-[12px] text-ink/70">Sent {whenLabel(mine.createdAt)}</span>
          </div>
          <p className="mt-2 whitespace-pre-line break-words text-[15px] leading-6 text-ink">{mine.message}</p>
          <p className="mt-2 text-[13px] text-ink/80">
            Estimate: {mine.estimate ? `${formatPKR(mine.estimate[0])} to ${formatPKR(mine.estimate[1])}` : "after checking"} · Can start {mine.canStart.toLowerCase()}
          </p>
          {mine.status === "accepted" && <p className="mt-2 text-[13px] font-semibold text-ink">The customer will book a visit with you. Their booking request shows in Bookings.</p>}
        </div>
      ) : locked ? (
        <div className="mt-4"><PlanLock plan="Verified" text="Sending offers to customers is part of the Verified and Featured plans." /></div>
      ) : j.status !== "open" ? (
        <p className="mt-4 rounded-xl bg-gray-50 p-3 text-[14px] text-ink/85">This need is no longer taking offers.</p>
      ) : (
        <div className="mt-4">
          <p className="text-[15px] font-extrabold text-ink">Send your offer</p>
          <OfferForm onSend={onSend} onCancel={onSkip} />
        </div>
      )}
    </Popup>
  );
}

const field = "w-full rounded-lg border-2 border-line bg-white px-3 text-[14px] text-ink outline-none focus:border-primary";

function OfferForm({ onSend, onCancel }: { onSend: (o: OfferBody) => Promise<void>; onCancel: () => void }) {
  const [message, setMessage] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [start, setStart] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  async function send() {
    const e: Record<string, string> = {};
    const a = Number(from);
    const b = Number(to);
    if (message.trim().length < 20) e.message = "Write at least 20 letters. Say how you will do the work.";
    if (!start) e.start = "Choose when you can start.";
    if (from || to) {
      if (!from || !to || a < 100 || b < 100) e.estimate = "Fill both amounts, at least 100 each, or leave both empty.";
      else if (b < a) e.estimate = "The second amount should be the same or higher.";
    }
    setErrors(e);
    if (Object.keys(e).length) return showFirstError();
    setBusy(true);
    try {
      await onSend({ message: message.trim(), estimateFrom: from && to ? a : null, estimateTo: from && to ? b : null, canStart: start });
    } catch (err) {
      setErrors({ form: err instanceof ApiError ? err.message : "Could not send the offer. Please try again." });
      setBusy(false);
    }
  }

  const num = (set: (v: string) => void) => (ev: React.ChangeEvent<HTMLInputElement>) => set(ev.target.value.replace(/\D/g, "").slice(0, 7));

  return (
    <div className="mt-2 space-y-3 rounded-xl border-2 border-primary/30 bg-mint/40 p-3 md:p-4">
      <label className="block">
        <span className="text-[14px] font-bold text-ink">Message to the customer</span>
        <textarea
          rows={3}
          maxLength={500}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Assalam o alaikum. I have done this work many times. I can come and check it first, then tell you the exact price."
          className={cn(field, "mt-1 py-2", errors.message && "border-danger")}
        />
        {errors.message && <span className="text-[13px] font-semibold text-danger">{errors.message}</span>}
      </label>

      <div>
        <span className="text-[14px] font-bold text-ink">When can you start?</span>
        <div className="mt-1 flex flex-wrap gap-1.5">
          {startOptions.map((s) => (
            <button key={s} type="button" onClick={() => setStart(s)} className={cn("h-9 rounded-lg border-2 px-3 text-[13px] font-bold", start === s ? "border-primary bg-white text-primary" : "border-line bg-white text-ink")}>
              {s}
            </button>
          ))}
        </div>
        {errors.start && <span className="text-[13px] font-semibold text-danger">{errors.start}</span>}
      </div>

      <div>
        <span className="text-[14px] font-bold text-ink">Rough estimate (optional)</span>
        <div className="mt-1 flex items-center gap-2">
          <input inputMode="numeric" value={from} onChange={num(setFrom)} placeholder="From PKR" aria-label="Estimate from" className={cn(field, "h-10 max-w-40")} />
          <span className="text-ink/70">to</span>
          <input inputMode="numeric" value={to} onChange={num(setTo)} placeholder="To PKR" aria-label="Estimate to" className={cn(field, "h-10 max-w-40")} />
        </div>
        <p className="mt-1 text-[12px] text-ink/70">Only a guide. You agree the final price after you check the work.</p>
        {errors.estimate && <span className="text-[13px] font-semibold text-danger">{errors.estimate}</span>}
      </div>

      {errors.form && <p role="alert" className="text-[13px] font-semibold text-danger">{errors.form}</p>}

      <div className="flex gap-2">
        <button type="button" onClick={onCancel} className={outlineBtn}><X className="size-4" /> Not for Me</button>
        <button type="button" disabled={busy} onClick={() => void send()} className={cn(primaryBtn, "disabled:opacity-60")}>
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} Send Offer
        </button>
      </div>
    </div>
  );
}
