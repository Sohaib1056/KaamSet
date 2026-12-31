"use client";

import { useState } from "react";
import { DetailHero } from "@/components/app-home";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  CircleAlert,
  CircleCheck,
  ClipboardList,
  HandCoins,
  History,
  Loader2,
  Phone,
  MapPin,
  MessageCircle,
  RotateCcw,
  Star,
  UserRound,
  X,
} from "lucide-react";
import { CardTitle, LoadState, outlineBtn, portalCard, primaryBtn } from "@/components/portal-ui";
import { ProblemReport } from "@/components/problem-report";
import { StatusBadge } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { cancelReasons, customerProblemReasons, statusLabel, whenLabel, type BookingStatus, type CustomerBooking } from "@/lib/bookings";
import { useRealtime } from "@/lib/realtime";
import { useApi } from "@/lib/use-api";
import { cn, formatPKR, unsplash } from "@/lib/utils";
import { Photo } from "@/components/photo";

const steps: { status: BookingStatus; label: string }[] = [
  { status: "requested", label: "Requested" },
  { status: "confirmed", label: "Confirmed" },
  { status: "in_progress", label: "Work started" },
  { status: "completed", label: "Done" },
];

export function BookingDetail() {
  const { id } = useParams<{ id: string }>();
  const { data, setData, error, reload } = useApi<CustomerBooking>(`/bookings/${encodeURIComponent(id)}`);
  // Reload when the other side changes something (a new notice arrives).
  useRealtime("notification:new", reload);
  if (!data) return <LoadState error={error} onRetry={reload} />;
  return <Detail booking={data} onChange={(b) => setData(() => b)} onReload={reload} />;
}

function Detail({ booking, onChange, onReload }: { booking: CustomerBooking; onChange: (b: CustomerBooking) => void; onReload: () => void }) {
  const [cancelling, setCancelling] = useState(false);
  const [notice, setNotice] = useState("");
  const v = booking.vendor;
  const status = booking.status;
  const first = v.name.split(" ")[0];

  // The customer may cancel until the professional starts the work.
  const canCancel = status === "requested" || status === "confirmed";
  const stepIndex = steps.findIndex((s) => s.status === status);

  async function cancel(reason: string) {
    const next = await api<CustomerBooking>(`/bookings/${booking.id}/cancel`, { method: "POST", body: { reason } });
    onChange(next);
    setCancelling(false);
    setNotice(`Booking cancelled. We told ${first}.`);
  }

  return (
    <div className="mx-auto max-w-[1180px] space-y-4">
      <DetailHero
        eyebrow={`Booking ${booking.ref}`}
        title={booking.service.title}
        badge={<StatusBadge status={statusLabel[status]} />}
        facts={[
          <><CalendarDays className="size-3.5 text-[#86efac]" /> {whenLabel(booking.visitStart)}</>,
          <><UserRound className="size-3.5 text-[#86efac]" /> {v.name}</>,
        ]}
      />
      <Link href="/dashboard/bookings" className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-ink/80 hover:text-primary max-lg:hidden">
        <ArrowLeft className="size-4" /> All bookings
      </Link>

      {/* Header */}
      <div className="flex flex-col gap-2 max-lg:hidden sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-[26px] font-extrabold leading-tight tracking-tight text-ink">{booking.service.title}</h2>
            <StatusBadge status={statusLabel[status]} />
          </div>
          <p className="text-[14px] text-ink/80">
            Booking {booking.ref} with {v.name}
          </p>
        </div>
      </div>

      {notice && (
        <p role="status" className="flex items-center gap-2 rounded-xl border-2 border-primary/30 bg-mint px-4 py-3 text-[14px] font-semibold text-ink">
          <CircleCheck className="size-5 shrink-0 text-primary" /> {notice}
          <button type="button" onClick={() => setNotice("")} aria-label="Close" className="ml-auto grid size-7 place-items-center rounded-md hover:bg-white">
            <X className="size-4" />
          </button>
        </p>
      )}

      {/* Progress */}
      {status === "cancelled" ? (
        <div className="flex items-start gap-3 rounded-2xl border-2 border-red-200 bg-danger-soft p-4">
          <CircleAlert className="mt-0.5 size-5 shrink-0 text-danger" />
          <div>
            <p className="text-[15px] font-extrabold text-ink">{booking.cancelledBy === "vendor" ? `${first} could not take this booking` : "You cancelled this booking"}</p>
            <p className="text-[14px] text-ink/80">{booking.cancelReason ? `Reason: ${booking.cancelReason}` : "The professional has been told."}</p>
          </div>
        </div>
      ) : (
        <ol className={cn(portalCard, "grid grid-cols-4 gap-1 p-4")}>
          {steps.map((s, i) => {
            const reached = i <= stepIndex;
            return (
              <li key={s.status} className="relative flex flex-col items-center gap-1.5 text-center">
                {i > 0 && <span className={cn("absolute right-1/2 top-4 h-1 w-full -translate-y-1/2 rounded", i <= stepIndex ? "bg-primary" : "bg-line")} />}
                <span
                  className={cn(
                    "relative grid size-8 place-items-center rounded-full border-2 text-[13px] font-extrabold",
                    reached ? "border-primary bg-primary text-white" : "border-line bg-white text-ink/60",
                  )}
                >
                  {i < stepIndex || status === "completed" ? <Check className="size-4" strokeWidth={3} /> : i + 1}
                </span>
                <span className={cn("text-[13px] font-bold", reached ? "text-ink" : "text-ink/60")}>{s.label}</span>
              </li>
            );
          })}
        </ol>
      )}

      <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-4">
          {/* Visit */}
          <section className={cn(portalCard, "p-4 md:p-5")}>
            <CardTitle icon={ClipboardList} title="Visit Details" />
            <dl className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-gray-50 p-3">
                <dt className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wide text-ink/70"><CalendarDays className="size-3.5" /> When</dt>
                <dd className="mt-0.5 text-[15px] font-bold text-ink">{whenLabel(booking.visitStart)}</dd>
              </div>
              <div className="rounded-xl bg-gray-50 p-3">
                <dt className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wide text-ink/70"><MapPin className="size-3.5" /> Where</dt>
                <dd className="mt-0.5 text-[15px] font-bold text-ink">{booking.address}</dd>
              </div>
              <div className="rounded-xl bg-gray-50 p-3 sm:col-span-2">
                <dt className="text-[12px] font-bold uppercase tracking-wide text-ink/70">What needs doing</dt>
                <dd className="mt-0.5 text-[15px] text-ink">{booking.details}</dd>
              </div>
            </dl>
          </section>

          {/* Price */}
          <section className={cn(portalCard, "p-4 md:p-5")}>
            <CardTitle icon={HandCoins} title="Price and Payment" />
            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <div className="flex-1 rounded-xl border-2 border-line p-3">
                <p className="text-[12px] font-bold uppercase tracking-wide text-ink/70">Agreed price</p>
                {booking.agreedPrice ? (
                  <p className="text-[22px] font-extrabold text-ink">{formatPKR(booking.agreedPrice)}</p>
                ) : (
                  <p className="text-[15px] font-bold text-ink">Not agreed yet</p>
                )}
                <p className="text-[13px] text-ink/80">
                  {booking.agreedPrice ? "Agreed with the professional before the work started." : `${first} will check the work and tell you the price first.`}
                </p>
              </div>
              <div className="flex-1 rounded-xl border-2 border-line p-3">
                <p className="text-[12px] font-bold uppercase tracking-wide text-ink/70">Payment</p>
                {booking.cashPaid ? (
                  <>
                    <p className="text-[22px] font-extrabold text-ink">{formatPKR(booking.cashPaid)}</p>
                    <p className="text-[13px] text-ink/80">Cash {first} noted as paid. Wrong amount? Report a problem.</p>
                  </>
                ) : (
                  <>
                    <p className="text-[15px] font-bold text-ink">Cash, after the work</p>
                    <p className="text-[13px] text-ink/80">Pay {first} directly. Any extra work needs your OK first.</p>
                  </>
                )}
              </div>
            </div>
          </section>

          {/* Review */}
          {booking.review && (
            <section id="review" className={cn(portalCard, "scroll-mt-20 p-4 md:p-5")}>
              <CardTitle icon={CircleCheck} title="Your Review" />
              <div className="mt-3 rounded-xl bg-mint p-3 text-[14px] text-ink">
                <p><span className="font-bold">{booking.review.rating} out of 5.</span> {booking.review.text}</p>
                {booking.review.reply && (
                  <p className="mt-2 border-l-4 border-primary/40 pl-3 text-ink/85"><span className="font-bold text-ink">{first} replied:</span> {booking.review.reply}</p>
                )}
              </div>
            </section>
          )}
          {booking.canReview && (
            <ReviewForm
              name={first ?? "the professional"}
              onSave={async (rating, text) => {
                await api(`/bookings/${booking.id}/review`, { method: "POST", body: { rating, text } });
                setNotice(`Thank you! Your review is on ${first}'s profile.`);
                onReload();
              }}
            />
          )}

          {/* Activity */}
          <section className={cn(portalCard, "p-4 md:p-5")}>
            <CardTitle icon={History} title="Activity" />
            <ol className="mt-4 space-y-3 border-l-2 border-line pl-4">
              {[...booking.events].reverse().map((e, i) => (
                <li key={i} className="relative">
                  <span className={cn("absolute -left-[23px] top-1 size-3 rounded-full border-2 border-white", i === 0 ? "bg-primary" : "bg-ink/30")} />
                  <p className="text-[14px] font-semibold text-ink">{e.text}</p>
                  <p className="text-[12px] text-ink/70">{whenLabel(e.at)}</p>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="space-y-4 xl:sticky xl:top-20 xl:self-start">
          {/* Professional */}
          <section className={cn(portalCard, "p-4")}>
            <div className="flex items-center gap-3">
              <span className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-mint">
                {v.photo && <Photo src={unsplash(v.photo, 160)} alt={v.name} fill sizes="56px" className="object-cover" />}
              </span>
              <div className="min-w-0">
                <p className="text-[17px] font-extrabold text-ink">{v.name}</p>
                <p className="text-[13px] text-ink/80">{v.trade}</p>
                {v.phone && (
                  <a href={`tel:${v.phone}`} className="mt-0.5 inline-flex items-center gap-1 text-[13px] font-bold text-primary hover:underline">
                    <Phone className="size-3.5" /> <span className="tabular-nums">{v.phone.replace(/^(\d{4})(\d+)$/, "$1 $2")}</span>
                  </a>
                )}
              </div>
            </div>
            <div className="mt-4 grid gap-2">
              <Link href={`/dashboard/messages?with=${v.id}`} className={primaryBtn}><MessageCircle className="size-4" /> Message {first}</Link>
              <Link href={`/vendors/${v.id}`} className={outlineBtn}><UserRound className="size-4" /> View Profile</Link>
            </div>
          </section>

          {/* Actions */}
          <section className={cn(portalCard, "p-4")}>
            <h3 className="text-[16px] font-extrabold text-ink">Manage Booking</h3>
            <div className="mt-3 grid gap-2">
              {canCancel && !cancelling && (
                <button type="button" onClick={() => setCancelling(true)} className={cn(outlineBtn, "hover:border-danger hover:text-danger")}>
                  <X className="size-4" /> Cancel Booking
                </button>
              )}
              {(status === "completed" || status === "cancelled") && (
                <Link href={`/dashboard/book/${v.id}?again=${booking.id}`} className={primaryBtn}><RotateCcw className="size-4" /> Book {first} Again</Link>
              )}
              {status !== "cancelled" && status !== "requested" && (
                <ProblemReport booking={booking.id} problem={booking.problem} reasons={customerProblemReasons} onSent={onReload} />
              )}
            </div>
            {canCancel && (
              <p className="mt-3 text-[13px] text-ink/80">Need another time? Message {first}, or cancel and book a new time.</p>
            )}
            {cancelling && <CancelForm onBack={() => setCancelling(false)} onCancel={cancel} />}
          </section>

          <p className="rounded-xl bg-gray-50 p-3 text-[13px] text-ink/80">
            Never pay before the work is done. If anything feels wrong, report it here or <Link href="/contact" className="font-bold text-primary hover:underline">contact us</Link>.
          </p>
        </aside>
      </div>
    </div>
  );
}

const box = "mt-3 space-y-3 rounded-xl border-2 border-line bg-gray-50 p-3";
const textArea = "w-full rounded-lg border-2 border-line bg-white px-3 py-2 text-[14px] text-ink outline-none focus:border-primary";

function CancelForm({ onCancel, onBack }: { onCancel: (reason: string) => Promise<void>; onBack: () => void }) {
  const [reason, setReason] = useState("");
  const [other, setOther] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (!reason) return setError("Choose a reason.");
    if (reason === "Other" && other.trim().length < 5) return setError("Tell us the reason in a few words.");
    setBusy(true);
    try {
      await onCancel(reason === "Other" ? other.trim() : reason);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not cancel. Please try again.");
      setBusy(false);
    }
  };
  return (
    <div className={box}>
      <p className="text-[14px] font-bold text-ink">Why are you cancelling?</p>
      <div className="space-y-1.5">
        {cancelReasons.map((r) => (
          <label key={r} className="flex cursor-pointer items-center gap-2 text-[14px] text-ink">
            <input type="radio" name="reason" checked={reason === r} onChange={() => { setReason(r); setError(""); }} className="size-4 accent-[#15803d]" />
            {r}
          </label>
        ))}
      </div>
      {reason === "Other" && <textarea rows={2} value={other} onChange={(e) => setOther(e.target.value)} placeholder="Tell us why" className={textArea} />}
      {error && <p className="text-[13px] font-semibold text-danger">{error}</p>}
      <div className="flex gap-2">
        <button type="button" onClick={onBack} className={cn(outlineBtn, "flex-1")}>Keep Booking</button>
        <button type="button" disabled={busy} onClick={() => void submit()} className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-danger px-4 text-[14px] font-bold text-white hover:opacity-90 disabled:opacity-60">
          {busy && <Loader2 className="size-4 animate-spin" />} Cancel Booking
        </button>
      </div>
    </div>
  );
}


/** Stars and a few words about a finished job. One review per booking; it shows on the profile. */
function ReviewForm({ name, onSave }: { name: string; onSave: (rating: number, text: string) => Promise<void> }) {
  const [rating, setRating] = useState(0);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const words = ["", "Poor", "Not good", "Okay", "Good", "Excellent"];

  async function save() {
    if (!rating) return setError("Choose 1 to 5 stars.");
    if (text.trim().length < 10) return setError("Write at least a few words about the work.");
    setBusy(true);
    setError("");
    try {
      await onSave(rating, text.trim());
    } catch (e) {
      setError(e instanceof ApiError ? (e.fields.text ?? e.fields.rating ?? e.message) : "Could not send. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section id="review" className={cn(portalCard, "scroll-mt-20 border-brand/50 p-4 md:p-5")}>
      <CardTitle icon={Star} title={`How Did ${name} Do?`} subtitle="Your review helps other people in your area choose." />
      <div className="mt-3 flex items-center gap-1" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => { setRating(n); setError(""); }} className="grid size-10 place-items-center rounded-lg hover:bg-mint">
            <Star className={cn("size-7", n <= rating ? "fill-star text-star" : "text-line")} />
          </button>
        ))}
        {rating > 0 && <span className="ml-2 text-[14px] font-bold text-ink">{words[rating]}</span>}
      </div>
      <label className="mt-3 block">
        <span className="sr-only">Your review</span>
        <textarea rows={3} maxLength={600} value={text} onChange={(e) => { setText(e.target.value); setError(""); }} placeholder="Was the work good? On time? Fair price?" className={textArea} />
      </label>
      {error && <p role="alert" className="mt-1 text-[13px] font-semibold text-danger">{error}</p>}
      <button type="button" disabled={busy} onClick={() => void save()} className={cn(primaryBtn, "mt-3 disabled:opacity-60")}>
        {busy ? <Loader2 className="size-4 animate-spin" /> : <Star className="size-4" />} Post Review
      </button>
    </section>
  );
}
