"use client";

import { useState } from "react";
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
  Lock,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Play,
  Star,
  X,
} from "lucide-react";
import { DetailHero } from "@/components/app-home";
import { PinMap } from "@/components/pin-map";
import { CardTitle, LoadState, outlineBtn, portalCard, primaryBtn } from "@/components/portal-ui";
import { ProblemReport } from "@/components/problem-report";
import { StatusBadge } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { declineReasons, statusLabel, vendorProblemReasons, whenLabel, type BookingStatus, type VendorBooking } from "@/lib/bookings";
import { refreshNotices } from "@/lib/notifications";
import { useRealtime } from "@/lib/realtime";
import { useApi } from "@/lib/use-api";
import { cn, directionsUrl, formatPKR } from "@/lib/utils";

const steps: { status: BookingStatus; label: string }[] = [
  { status: "requested", label: "New request" },
  { status: "confirmed", label: "Accepted" },
  { status: "in_progress", label: "Work started" },
  { status: "completed", label: "Done" },
];

type Panel = "none" | "decline" | "price" | "done" | "cash";

const box = "mt-3 space-y-3 rounded-xl border-2 border-line bg-gray-50 p-3";
const field = "w-full rounded-lg border-2 border-line bg-white px-3 text-[14px] text-ink outline-none focus:border-primary";

export function JobDetail() {
  const { id } = useParams<{ id: string }>();
  const { data, setData, error, reload } = useApi<VendorBooking>(`/vendor/bookings/${encodeURIComponent(id)}`);
  // Reload when the other side changes something (a new notice arrives).
  useRealtime("notification:new", reload);
  if (!data) return <LoadState error={error} onRetry={reload} />;
  return <Detail job={data} onChange={(next) => setData(() => next)} onReload={reload} />;
}

function Detail({ job, onChange, onReload }: { job: VendorBooking; onChange: (job: VendorBooking) => void; onReload: () => void }) {
  const [panel, setPanel] = useState<Panel>("none");
  const [notice, setNotice] = useState("");
  const [failed, setFailed] = useState("");
  const [busy, setBusy] = useState(false);
  const status = job.status;
  const price = job.agreedPrice;
  const first = job.customer.name.split(" ")[0];
  const accepted = status === "confirmed" || status === "in_progress" || status === "completed";
  const stepIndex = steps.findIndex((s) => s.status === status);
  const when = whenLabel(job.visitStart);

  /** Runs one step of the job on the API; the page shows what the API saved. */
  const act = async (action: string, body: unknown, message: string) => {
    setBusy(true);
    setFailed("");
    try {
      onChange(await api<VendorBooking>(`/vendor/bookings/${job.id}/${action}`, { method: "POST", body }));
      refreshNotices(); // the waiting-requests count on the Bookings tab
      setNotice(message);
      setPanel("none");
    } catch (e) {
      setFailed(e instanceof ApiError ? e.message : "Could not save. Please try again.");
      throw e;
    } finally {
      setBusy(false);
    }
  };
  const run = (action: string, message: string) => void act(action, undefined, message).catch(() => {});
  const toggle = (p: Panel) => setPanel(panel === p ? "none" : p);

  return (
    <div className="space-y-4">
      <DetailHero
        eyebrow={`Booking ${job.ref}`}
        title={job.service.title}
        badge={<StatusBadge status={statusLabel[status]} />}
        facts={[
          <><CalendarDays className="size-3.5 text-[#86efac]" /> {when}</>,
          <><MapPin className="size-3.5 text-[#86efac]" /> {job.area}</>,
        ]}
      />
      <Link href="/vendor/requests" className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-ink/80 hover:text-primary max-lg:hidden">
        <ArrowLeft className="size-4" /> All bookings
      </Link>

      <div className="max-lg:hidden">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-[26px] font-extrabold leading-tight tracking-tight text-ink">{job.service.title}</h2>
          <StatusBadge status={statusLabel[status]} />
        </div>
        <p className="text-[14px] text-ink/80">
          Booking {job.ref} from {job.customer.name} · received {whenLabel(job.createdAt)}
        </p>
      </div>

      {notice && (
        <p role="status" className="flex items-center gap-2 rounded-xl border-2 border-primary/30 bg-mint px-4 py-3 text-[14px] font-semibold text-ink">
          <CircleCheck className="size-5 shrink-0 text-primary" /> {notice}
          <button type="button" onClick={() => setNotice("")} aria-label="Close" className="ml-auto grid size-7 place-items-center rounded-md hover:bg-white">
            <X className="size-4" />
          </button>
        </p>
      )}

      {failed && (
        <p role="alert" className="rounded-xl border-2 border-red-200 bg-danger-soft px-4 py-3 text-[14px] font-semibold text-ink">{failed}</p>
      )}

      {status === "cancelled" ? (
        <div className="flex items-start gap-3 rounded-2xl border-2 border-red-200 bg-danger-soft p-4">
          <CircleAlert className="mt-0.5 size-5 shrink-0 text-danger" />
          <div>
            <p className="text-[15px] font-extrabold text-ink">{job.cancelledBy === "customer" ? `${first} cancelled this booking` : "You closed this booking"}</p>
            <p className="text-[14px] text-ink/80">{job.cancelReason ? `Reason: ${job.cancelReason}` : "The customer has been told."}</p>
          </div>
        </div>
      ) : (
        <ol className={cn(portalCard, "grid grid-cols-4 gap-1 p-4")}>
          {steps.map((s, i) => {
            const reached = i <= stepIndex;
            return (
              <li key={s.status} className="relative flex flex-col items-center gap-1.5 text-center">
                {i > 0 && <span className={cn("absolute right-1/2 top-4 h-1 w-full -translate-y-1/2 rounded", reached ? "bg-primary" : "bg-line")} />}
                <span className={cn("relative grid size-8 place-items-center rounded-full border-2 text-[13px] font-extrabold", reached ? "border-primary bg-primary text-white" : "border-line bg-white text-ink/60")}>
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
          <section className={cn(portalCard, "p-4 md:p-5")}>
            <CardTitle icon={ClipboardList} title="The Job" />
            <dl className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-gray-50 p-3">
                <dt className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wide text-ink/70"><CalendarDays className="size-3.5" /> When</dt>
                <dd className="mt-0.5 text-[15px] font-bold text-ink">{when}</dd>
              </div>
              <div className="rounded-xl bg-gray-50 p-3">
                <dt className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wide text-ink/70"><MapPin className="size-3.5" /> Where</dt>
                <dd className="mt-0.5 text-[15px] font-bold text-ink">{accepted && job.address ? `${job.address}, ${job.area}` : job.area}</dd>
              </div>
              <div className="rounded-xl bg-gray-50 p-3 sm:col-span-2">
                <dt className="text-[12px] font-bold uppercase tracking-wide text-ink/70">What needs doing</dt>
                <dd className="mt-0.5 text-[15px] text-ink">{job.details}</dd>
              </div>
            </dl>
            {accepted && job.location && (
              <div className="mt-4">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[14px] font-bold text-ink">{first}&apos;s home on the map</p>
                  <a href={directionsUrl(job.location)} target="_blank" rel="noopener noreferrer" className={cn(primaryBtn, "h-10")}>
                    <Navigation className="size-4" /> Get Directions
                  </a>
                </div>
                <PinMap value={job.location} />
              </div>
            )}
          </section>

          <section className={cn(portalCard, "p-4 md:p-5")}>
            <CardTitle icon={HandCoins} title="Price and Payment" />
            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <div className="flex-1 rounded-xl border-2 border-line p-3">
                <p className="text-[12px] font-bold uppercase tracking-wide text-ink/70">Agreed price</p>
                {price ? <p className="text-[22px] font-extrabold text-ink">{formatPKR(price)}</p> : <p className="text-[15px] font-bold text-ink">Not recorded yet</p>}
                <p className="text-[13px] text-ink/80">Check the work, agree the price with {first}, then record it here.</p>
              </div>
              <div className="flex-1 rounded-xl border-2 border-line p-3">
                <p className="text-[12px] font-bold uppercase tracking-wide text-ink/70">{job.cash ? "Cash received" : "Payment"}</p>
                {job.cash ? (
                  <>
                    <p className="text-[22px] font-extrabold text-ink">{formatPKR(job.cash.amount)}</p>
                    <p className="text-[13px] text-ink/80">
                      {job.cash.material ? `${formatPKR(job.cash.material)} spent on material. ` : ""}
                      {job.cash.state === "disputed" ? "Our team is checking this payment." : "Shown in your earnings."}
                    </p>
                    {job.cash.state !== "disputed" && panel !== "cash" && (
                      <button type="button" onClick={() => setPanel("cash")} className="mt-1 text-[13px] font-bold text-primary hover:underline">Correct the Amount</button>
                    )}
                  </>
                ) : (
                  <>
                    <p className="text-[15px] font-bold text-ink">Cash, after the work</p>
                    <p className="text-[13px] text-ink/80">Ask for the agreed amount only. Extra work needs {first}&apos;s OK first.</p>
                  </>
                )}
              </div>
            </div>
            {panel === "cash" && job.cash && (
              <CashForm
                initial={job.cash.amount}
                material={job.cash.material}
                label="Save Amount"
                busy={busy}
                onBack={() => setPanel("none")}
                onSave={(cash, material) => act("cash", { cash, material }, "Cash amount saved.")}
              />
            )}
          </section>

          {status === "completed" && (
            <section className={cn(portalCard, "p-4 md:p-5")}>
              <CardTitle icon={Star} title="Customer Review" />
              {job.review ? (
                <div className="mt-3 rounded-xl bg-gray-50 p-3">
                  <span className="flex" aria-label={`${job.review.rating} out of 5`}>
                    {Array.from({ length: 5 }, (_, i) => (
                      <Star key={i} className={i < job.review!.rating ? "size-5 fill-star text-star" : "size-5 text-line"} />
                    ))}
                  </span>
                  <p className="mt-1 text-[15px] text-ink">{job.review.text}</p>
                  {job.review.reply ? (
                    <p className="mt-2 border-l-4 border-primary/40 pl-3 text-[14px] text-ink/85"><span className="font-bold text-ink">Your reply:</span> {job.review.reply}</p>
                  ) : (
                    <Link href="/vendor/reviews" className="mt-2 inline-block text-[13px] font-bold text-primary hover:underline">Reply to {first}</Link>
                  )}
                </div>
              ) : (
                <p className="mt-3 text-[14px] text-ink/80">When {first} leaves a review, it shows here and on your profile.</p>
              )}
            </section>
          )}

          <section className={cn(portalCard, "p-4 md:p-5")}>
            <CardTitle icon={History} title="Activity" />
            <ol className="mt-4 space-y-3 border-l-2 border-line pl-4">
              {[...job.events].reverse().map((e, i) => (
                <li key={i} className="relative">
                  <span className={cn("absolute -left-[23px] top-1 size-3 rounded-full border-2 border-white", i === 0 ? "bg-primary" : "bg-ink/30")} />
                  <p className="text-[14px] font-semibold text-ink">{e.text}</p>
                  <p className="text-[12px] text-ink/70">{whenLabel(e.at)}</p>
                </li>
              ))}
            </ol>
          </section>
        </div>

        {/* Phones: the customer and the next step come first, so replying is one tap */}
        <aside className="space-y-4 max-xl:order-first xl:sticky xl:top-20 xl:self-start">
          {/* Customer */}
          <section className={cn(portalCard, "p-4")}>
            <div className="flex items-center gap-3">
              <span className="grid size-12 shrink-0 place-items-center rounded-full bg-primary text-[15px] font-bold text-white">
                {job.customer.name.split(" ").map((w) => w[0]).join("").slice(0, 2)}
              </span>
              <div>
                <p className="text-[17px] font-extrabold text-ink">{job.customer.name}</p>
                <p className="text-[13px] text-ink/80">Customer · {job.area}</p>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-2 rounded-lg bg-gray-50 px-3 py-2 text-[14px] text-ink">
              {accepted && job.customer.phone ? (
                <>
                  <Phone className="size-4 text-primary" /> <a href={`tel:${job.customer.phone}`} className="font-bold tabular-nums hover:text-primary">{job.customer.phone.replace(/^(\d{4})(\d+)$/, "$1 $2")}</a>
                  <a href={`tel:${job.customer.phone}`} className="ml-auto rounded-full bg-primary px-3.5 py-1.5 text-[13px] font-bold text-white">Call</a>
                </>
              ) : (
                <>
                  <Lock className="size-4 text-ink/60" /> Phone, address and map show after you accept.
                </>
              )}
            </div>
            <Link href={`/vendor/messages?booking=${job.id}`} className={cn(outlineBtn, "mt-3 w-full")}>
              <MessageCircle className="size-4" /> Message {first}
            </Link>
            {accepted || job.problem ? (
              <div className="mt-2">
                <ProblemReport booking={job.id} problem={job.problem} reasons={vendorProblemReasons} onSent={onReload} />
              </div>
            ) : null}
          </section>

          {/* Next step */}
          {status !== "cancelled" && status !== "completed" && (
            <section className={cn(portalCard, "p-4")}>
              <h3 className="text-[16px] font-extrabold text-ink">
                {status === "requested" ? "Reply to this request" : status === "confirmed" ? "Before you start" : "Finish the job"}
              </h3>

              {status === "requested" && (
                <div className="mt-3 grid gap-2">
                  <button type="button" disabled={busy} onClick={() => run("accept", "Accepted. You can now see the address and phone.")} className={cn(primaryBtn, "disabled:opacity-60")}>
                    {busy ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} Accept for {when}
                  </button>
                  <button type="button" onClick={() => toggle("decline")} className={cn(outlineBtn, "hover:border-danger hover:text-danger")}><X className="size-4" /> Decline</button>
                  <p className="text-[12px] text-ink/70">Cannot come at this time? Message {first} first, or decline so they can book again.</p>
                </div>
              )}

              {status === "confirmed" && (
                <div className="mt-3 grid gap-2">
                  <button type="button" onClick={() => toggle("price")} className={price ? outlineBtn : primaryBtn}>
                    <HandCoins className="size-4" /> {price ? "Change Agreed Price" : "Record Agreed Price"}
                  </button>
                  <button
                    type="button"
                    disabled={!price || busy}
                    onClick={() => run("start", "Work started. Mark it done when you finish.")}
                    className={cn(price ? primaryBtn : outlineBtn, "disabled:cursor-not-allowed disabled:opacity-50")}
                  >
                    <Play className="size-4" /> Start Work
                  </button>
                  {!price && <p className="text-[12px] text-ink/70">Record the price you agreed with {first} before you start.</p>}
                  <button type="button" onClick={() => toggle("decline")} className={cn(outlineBtn, "hover:border-danger hover:text-danger")}><X className="size-4" /> Cancel Visit</button>
                </div>
              )}

              {status === "in_progress" && (
                <div className="mt-3 grid gap-2">
                  <button type="button" onClick={() => toggle("done")} className={primaryBtn}><CircleCheck className="size-4" /> Mark as Done</button>
                  <button type="button" onClick={() => toggle("price")} className={outlineBtn}><HandCoins className="size-4" /> Change Agreed Price</button>
                </div>
              )}

              {panel === "decline" && (
                <Decline
                  label={status === "requested" ? "Decline request" : "Cancel visit"}
                  busy={busy}
                  onBack={() => setPanel("none")}
                  onSend={(reason) => act(status === "requested" ? "decline" : "cancel", { reason }, `${first} can see why on the booking.`)}
                />
              )}
              {panel === "price" && (
                <PriceForm
                  current={price ?? undefined}
                  busy={busy}
                  onBack={() => setPanel("none")}
                  onSave={(n) => act("price", { amount: n }, `Price saved. ${first} can see ${formatPKR(n)} on the booking.`)}
                />
              )}
              {panel === "done" && (
                <CashForm
                  initial={price}
                  material={null}
                  label="Mark as Done"
                  busy={busy}
                  onBack={() => setPanel("none")}
                  onSave={(cash, material) => act("complete", { cash, material }, `Job done. ${formatPKR(cash)} added to your earnings.`)}
                />
              )}
            </section>
          )}

          <p className="rounded-xl bg-gray-50 p-3 text-[13px] text-ink/80">
            Reply fast and keep your time. Late or missed visits lower your place in search.
          </p>
        </aside>
      </div>
    </div>
  );
}

function Decline({ label, busy, onSend, onBack }: { label: string; busy: boolean; onSend: (reason: string) => Promise<void>; onBack: () => void }) {
  const [reason, setReason] = useState("");
  const [other, setOther] = useState("");
  const [error, setError] = useState("");
  const send = () => {
    if (!reason) return setError("Choose a reason.");
    if (reason === "Other" && other.trim().length < 5) return setError("Write the reason in a few words.");
    onSend(reason === "Other" ? other.trim() : reason).catch(() => {});
  };
  return (
    <div className={box}>
      <p className="text-[14px] font-bold text-ink">Tell the customer why</p>
      <div className="space-y-1.5">
        {declineReasons.map((r) => (
          <label key={r} className="flex cursor-pointer items-center gap-2 text-[14px] text-ink">
            <input type="radio" name="decline" checked={reason === r} onChange={() => { setReason(r); setError(""); }} className="size-4 accent-[#15803d]" /> {r}
          </label>
        ))}
      </div>
      {reason === "Other" && <textarea rows={2} value={other} onChange={(e) => setOther(e.target.value)} className={cn(field, "py-2")} placeholder="Write the reason" />}
      {error && <p className="text-[13px] font-semibold text-danger">{error}</p>}
      <div className="flex gap-2">
        <button type="button" onClick={onBack} className={cn(outlineBtn, "flex-1")}>Back</button>
        <button type="button" disabled={busy} onClick={send} className="inline-flex h-10 flex-1 items-center justify-center rounded-lg bg-danger px-3 text-[14px] font-bold text-white hover:opacity-90 disabled:opacity-60">{label}</button>
      </div>
    </div>
  );
}

function PriceForm({ current, busy, onSave, onBack }: { current?: number; busy: boolean; onSave: (n: number) => Promise<void>; onBack: () => void }) {
  const [value, setValue] = useState(current ? String(current) : "");
  const [error, setError] = useState("");
  const save = () => {
    const n = Number(value.replace(/,/g, ""));
    if (!Number.isFinite(n) || n < 100) return setError("Enter the amount in rupees, at least 100.");
    if (n > 500000) return setError("That looks too high. Check the amount.");
    onSave(Math.round(n)).catch(() => {});
  };
  return (
    <div className={box}>
      <label className="block">
        <span className="text-[14px] font-bold text-ink">Price you agreed (PKR)</span>
        <input inputMode="numeric" value={value} onChange={(e) => { setValue(e.target.value.replace(/[^\d,]/g, "")); setError(""); }} placeholder="2500" className={cn(field, "mt-1 h-10")} />
      </label>
      <p className="text-[12px] text-ink/70">Only record a price the customer has agreed to. They will see it on the booking.</p>
      {error && <p className="text-[13px] font-semibold text-danger">{error}</p>}
      <div className="flex gap-2">
        <button type="button" onClick={onBack} className={cn(outlineBtn, "flex-1")}>Back</button>
        <button type="button" disabled={busy} onClick={save} className={cn(primaryBtn, "flex-1 disabled:opacity-60")}>Save Price</button>
      </div>
    </div>
  );
}

/** The cash the customer paid, and optionally what the material cost: for the vendor's own earnings. */
function CashForm({ initial, material, label, busy, onSave, onBack }: { initial: number | null; material: number | null; label: string; busy: boolean; onSave: (cash: number, material?: number) => Promise<void>; onBack: () => void }) {
  const [cash, setCash] = useState(initial ? String(initial) : "");
  const [spent, setSpent] = useState(material ? String(material) : "");
  const [error, setError] = useState("");
  const num = (v: string) => Number(v.replace(/,/g, ""));
  const save = () => {
    const c = num(cash);
    const m = spent.trim() ? num(spent) : undefined;
    if (!Number.isFinite(c) || c < 100) return setError("Enter the cash you received, at least PKR 100.");
    if (m !== undefined && (!Number.isFinite(m) || m > c)) return setError("Material cannot be more than the cash you received.");
    onSave(Math.round(c), m === undefined ? undefined : Math.round(m)).catch(() => {});
  };
  const clean = (v: string) => v.replace(/[^\d,]/g, "");
  return (
    <div className={box}>
      <label className="block">
        <span className="text-[14px] font-bold text-ink">Cash you received (PKR)</span>
        <input inputMode="numeric" value={cash} onChange={(e) => { setCash(clean(e.target.value)); setError(""); }} placeholder="2500" className={cn(field, "mt-1 h-10")} />
      </label>
      <label className="block">
        <span className="text-[14px] font-bold text-ink">Spent on material (optional)</span>
        <input inputMode="numeric" value={spent} onChange={(e) => { setSpent(clean(e.target.value)); setError(""); }} placeholder="0" className={cn(field, "mt-1 h-10")} />
      </label>
      <p className="text-[12px] text-ink/70">Only you see the material cost. The customer sees the cash amount on the booking.</p>
      {error && <p className="text-[13px] font-semibold text-danger">{error}</p>}
      <div className="flex gap-2">
        <button type="button" onClick={onBack} className={cn(outlineBtn, "flex-1")}>Back</button>
        <button type="button" disabled={busy} onClick={save} className={cn(primaryBtn, "flex-1 disabled:opacity-60")}>{label}</button>
      </div>
    </div>
  );
}
