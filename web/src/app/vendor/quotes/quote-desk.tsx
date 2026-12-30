"use client";

import { useState } from "react";
import Image from "next/image";
import { CalendarClock, CircleCheck, Clock, Image as ImageIcon, Loader2, MapPin, Send, X } from "lucide-react";
import { Popup, QuickMessage } from "@/components/quote-popup";
import { LoadState, outlineBtn, portalCard, primaryBtn } from "@/components/portal-ui";
import { api, ApiError } from "@/lib/api";
import { whenLabel } from "@/lib/bookings";
import type { QuoteState, VendorQuote } from "@/lib/quotes";
import { useRealtime } from "@/lib/realtime";
import { useApi } from "@/lib/use-api";
import { cn, formatPKR } from "@/lib/utils";

const tabs: { state: QuoteState; label: string }[] = [
  { state: "new", label: "New" },
  { state: "replied", label: "Replied" },
  { state: "declined", label: "Declined" },
];
const declineReasons = ["Outside my work area", "I do not do this work", "Too busy right now"];

export function QuoteDesk() {
  const { data, setData, error, reload } = useApi<VendorQuote[]>("/vendor/quotes");
  // Reload when the other side changes something (a new notice arrives).
  useRealtime("notification:new", reload);
  const [tab, setTab] = useState<QuoteState>("new");
  const [notice, setNotice] = useState("");
  if (!data) return <LoadState error={error} onRetry={reload} />;
  const list = data;
  const rows = list.filter((q) => q.state === tab);

  /** Sends a reply or a decline, then shows the saved request. */
  const answer = async (q: VendorQuote, action: "reply" | "decline", body: unknown, msg: string) => {
    const next = await api<VendorQuote>(`/vendor/quotes/${q.id}/${action}`, { method: "POST", body });
    setData((all) => all?.map((x) => (x.id === next.id ? next : x)) ?? null);
    setNotice(msg);
  };

  return (
    <div className="space-y-3">
      <div className="flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:flex-wrap" role="tablist">
        {tabs.map(({ state: t, label }) => {
          const n = list.filter((q) => q.state === t).length;
          return (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={cn("inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border-2 px-3.5 text-[14px] font-bold transition", tab === t ? "border-primary bg-primary text-white" : "border-line bg-white text-ink hover:border-primary/40")}
            >
              {label} <span className={cn("rounded-full px-1.5 text-[12px]", tab === t ? "bg-white/20" : t === "new" && n ? "bg-amber-100 text-amber-800" : "bg-gray-100")}>{n}</span>
            </button>
          );
        })}
      </div>

      {notice && (
        <p role="status" className="flex items-center gap-1.5 text-[14px] font-semibold text-primary">
          <CircleCheck className="size-4" /> {notice}
        </p>
      )}

      {rows.length === 0 && <div className={cn(portalCard, "p-8 text-center max-lg:border max-lg:border-line text-[14px] text-ink/80")}>No {tab} quote requests.</div>}
      <div className="space-y-2.5">
      {rows.map((q) => (
        <QuoteCard key={q.id} q={q} answer={answer} />
      ))}
      </div>
    </div>
  );
}

type Answer = (q: VendorQuote, action: "reply" | "decline", body: unknown, msg: string) => Promise<void>;

function QuoteCard({ q, answer }: { q: VendorQuote; answer: Answer }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {open && <RequestDetails q={q} answer={answer} onClose={() => setOpen(false)} />}
      <button type="button" onClick={() => setOpen(true)} className={cn(portalCard, "block w-full px-4 py-3 text-left transition hover:border-primary/40 max-lg:border max-lg:border-line max-lg:active:bg-mint/40")}>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <h2 className="text-[16px] font-extrabold leading-snug text-ink">{q.service?.title ?? "General work"}</h2>
          <span className={cn("rounded-full px-2 py-0.5 text-[12px] font-bold", stateTone[q.state])}>{stateText[q.state]}</span>
          <span className="ml-auto text-[15px] font-extrabold text-ink max-sm:hidden">
            {q.reply ? `${formatPKR(q.reply.from)} – ${formatPKR(q.reply.to)}` : <span className="text-[13px] font-semibold text-ink/60">{q.ref}</span>}
          </span>
        </div>
        <p className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[13px] text-ink/80">
          <span className="font-semibold text-ink">{q.customer}</span>
          <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" /> {q.area}</span>
          <span className="inline-flex items-center gap-1"><CalendarClock className="size-3.5" /> {q.whenNeeded}</span>
          <span className="inline-flex items-center gap-1"><Clock className="size-3.5" /> {whenLabel(q.createdAt)}</span>
          {q.photos.length > 0 && <span className="inline-flex items-center gap-1"><ImageIcon className="size-3.5" /> {q.photos.length}</span>}
        </p>
        <p className="mt-1 flex items-center gap-2 text-[14px] text-ink/85">
          <span className="min-w-0 flex-1 truncate max-sm:line-clamp-2 max-sm:whitespace-normal">{q.reply ? <>Your quotation: {q.reply.message}</> : q.declineReason ? <>You declined: {q.declineReason}</> : q.details}</span>
          <span className="shrink-0 text-[13px] font-bold text-primary max-sm:hidden">{q.state === "new" ? "View & Reply" : "View"} →</span>
        </p>
        {/* Phones: the price and the action at the bottom of the card */}
        <span className="mt-3 flex items-center justify-between gap-3 border-t border-line pt-2.5 sm:hidden">
          <span className="text-[15px] font-extrabold text-ink">{q.reply ? `${formatPKR(q.reply.from)} – ${formatPKR(q.reply.to)}` : <span className="text-[13px] font-semibold text-ink/60">{q.ref}</span>}</span>
          <span className="inline-flex h-9 shrink-0 items-center rounded-full bg-primary px-4 text-[13px] font-bold text-white">{q.state === "new" ? "Reply" : "View"}</span>
        </span>

      </button>
    </>
  );
}

const stateText: Record<QuoteState, string> = { new: "Waiting for your reply", replied: "Replied", declined: "Declined" };
const stateTone: Record<QuoteState, string> = { new: "bg-warning-soft text-amber-800", replied: "bg-mint text-primary", declined: "bg-gray-200 text-ink/80" };
const field = "h-10 w-full rounded-lg border-2 border-line bg-white px-3 text-[14px] text-ink outline-none focus:border-primary";

/** The whole request in a pop-up: reply or decline it there, and message the customer. */
function RequestDetails({ q, answer, onClose }: { q: VendorQuote; answer: Answer; onClose: () => void }) {
  const [mode, setMode] = useState<"view" | "reply" | "decline">("view");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [message, setMessage] = useState("");
  const [visit, setVisit] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const first = q.customer.split(" ")[0];
  const facts: [string, string][] = [["Customer", q.customer], ["Area", q.area], ["When", q.whenNeeded], ["Asked", whenLabel(q.createdAt)]];

  async function send(action: "reply" | "decline", body: unknown, msg: string) {
    setBusy(true);
    try {
      await answer(q, action, body, msg);
      onClose();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not send. Please try again.");
      setBusy(false);
    }
  }

  function sendReply() {
    const a = Number(from);
    const b = Number(to);
    if (!Number.isInteger(a) || !Number.isInteger(b) || a < 100 || b < 100) return setError("Enter both amounts in whole rupees, at least 100.");
    if (b < a) return setError("The second amount must be the same or higher.");
    if (message.trim().length < 20) return setError("Write at least 20 letters: what is included and what can change the price.");
    if (/\d{10,}/.test(message.replace(/[\s-]/g, ""))) return setError("Do not share phone numbers. They are shared once the customer books.");
    void send("reply", { from: a, to: b, message: message.trim(), needsVisit: visit }, `Quotation sent to ${first}.`);
  }

  function decline() {
    if (!reason) return setError("Choose a reason.");
    void send("decline", { reason }, `${first} was told you cannot take this job.`);
  }

  return (
    <Popup title={`${q.service?.title ?? "General work"} · ${q.ref}`} onClose={onClose}>
      <dl className="grid grid-cols-2 gap-2 text-[13px]">
        {facts.map(([label, value]) => (
          <div key={label} className="rounded-lg bg-gray-50 px-3 py-2">
            <dt className="text-[12px] font-semibold text-ink/60">{label}</dt>
            <dd className="truncate font-bold text-ink">{value}</dd>
          </div>
        ))}
      </dl>

      <p className="mt-4 text-[12px] font-bold uppercase tracking-wide text-ink/60">What {first} needs</p>
      <p className="mt-1 whitespace-pre-line break-words rounded-xl bg-gray-50 p-3 text-[14px] leading-6 text-ink">{q.details}</p>
      {q.photos.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {q.photos.map((url) => (
            <a key={url} href={url} target="_blank" rel="noreferrer" className="relative size-20 overflow-hidden rounded-xl border-2 border-line bg-mint">
              <Image src={url} alt="Photo from the customer" fill sizes="80px" unoptimized className="object-cover" />
            </a>
          ))}
        </div>
      )}

      {q.reply && (
        <div className="mt-4 rounded-2xl border-2 border-primary/25 bg-mint/50 p-4">
          <p className="text-[12px] font-bold uppercase tracking-wide text-primary">Your quotation · {whenLabel(q.reply.at)}</p>
          <p className="mt-1 text-[22px] font-extrabold tracking-tight text-ink">{formatPKR(q.reply.from)} – {formatPKR(q.reply.to)}</p>
          <p className="mt-2 whitespace-pre-line break-words text-[15px] leading-6 text-ink">{q.reply.message}</p>
          {q.reply.needsVisit && <p className="mt-2 text-[13px] font-semibold text-ink/80">Exact price after a visit.</p>}
        </div>
      )}
      {q.state === "declined" && <p className="mt-4 rounded-xl bg-gray-50 p-3 text-[14px] text-ink/85">You declined{q.declineReason ? `: ${q.declineReason}` : "."}</p>}

      {q.state === "new" && mode === "view" && (
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => setMode("reply")} className={primaryBtn}><Send className="size-4" /> Send Quotation</button>
          <button type="button" onClick={() => setMode("decline")} className={outlineBtn}>Can&apos;t Take It</button>
        </div>
      )}

      {mode === "reply" && (
        <div className="mt-4 space-y-3 rounded-xl border-2 border-primary/30 bg-mint/30 p-3">
          <div>
            <span className="mb-1 block text-[14px] font-bold text-ink">Rough price range</span>
            <div className="flex items-center gap-2">
              <span className="text-[14px] font-bold text-ink/70">PKR</span>
              <input inputMode="numeric" value={from} onChange={(e) => { setFrom(e.target.value.replace(/\D/g, "")); setError(""); }} placeholder="From" aria-label="From" className={field} />
              <span className="text-ink/60">to</span>
              <input inputMode="numeric" value={to} onChange={(e) => { setTo(e.target.value.replace(/\D/g, "")); setError(""); }} placeholder="To" aria-label="To" className={field} />
            </div>
          </div>
          <label className="block">
            <span className="mb-1 block text-[14px] font-bold text-ink">Message</span>
            <textarea
              value={message}
              onChange={(e) => { setMessage(e.target.value); setError(""); }}
              rows={3}
              maxLength={400}
              placeholder="What is included, how long it takes, what can change the price."
              className="w-full rounded-lg border-2 border-line bg-white px-3 py-2 text-[14px] text-ink outline-none focus:border-primary"
            />
          </label>
          <label className="flex items-center gap-2 text-[14px] text-ink">
            <input type="checkbox" checked={visit} onChange={(e) => setVisit(e.target.checked)} className="size-4 accent-primary" />
            I need to see the work before giving the exact price
          </label>
          {error && <p className="text-[13px] font-semibold text-red-700">{error}</p>}
          <div className="flex gap-2">
            <button type="button" onClick={() => { setMode("view"); setError(""); }} className={cn(outlineBtn, "h-9 px-3")}>Back</button>
            <button type="button" disabled={busy} onClick={sendReply} className={cn(primaryBtn, "h-9 px-3 disabled:opacity-60")}>{busy ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} Send Quotation</button>
          </div>
          <p className="text-[12px] text-ink/70">This is a guide price only. The final price is agreed with the customer before work starts.</p>
        </div>
      )}

      {mode === "decline" && (
        <div className="mt-4 space-y-2 rounded-xl border-2 border-line bg-gray-50 p-3">
          <p className="text-[14px] font-bold text-ink">Why can&apos;t you take it?</p>
          <div className="flex flex-wrap gap-2">
            {declineReasons.map((r) => (
              <button key={r} type="button" onClick={() => { setReason(r); setError(""); }} className={cn("rounded-full border-2 px-3 py-1 text-[13px] font-semibold", reason === r ? "border-primary bg-primary text-white" : "border-line bg-white text-ink")}>
                {r}
              </button>
            ))}
          </div>
          {error && <p className="text-[13px] font-semibold text-red-700">{error}</p>}
          <div className="flex gap-2">
            <button type="button" onClick={() => { setMode("view"); setError(""); }} className={cn(outlineBtn, "h-9 px-3")}>Back</button>
            <button type="button" disabled={busy} onClick={decline} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-red-600 px-3 text-[14px] font-bold text-white hover:bg-red-700 disabled:opacity-60"><X className="size-4" /> Decline</button>
          </div>
        </div>
      )}

      <div className="mt-4">
        <QuickMessage open={{ quote: q.id }} to={first} chatHref={`/vendor/messages?quote=${q.id}`} />
      </div>
    </Popup>
  );
}
