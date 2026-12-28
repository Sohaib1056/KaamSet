"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, Expand, CircleCheck, Clock, ImageOff, MapPin, MessageSquareWarning, Phone, Tag, UserRound, X } from "lucide-react";
import { priceLabel } from "@/lib/data";
import { workPlaces } from "@/lib/vendor-portal";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import { errorText, stampLabel, type ServiceReview } from "@/lib/admin-api";
import { LoadState, outlineBtn, portalCard, primaryBtn } from "@/components/portal-ui";

export function ServiceQueue() {
  const { data, error, reload } = useApi<ServiceReview[]>("/admin/services");
  if (!data) return <LoadState error={error} onRetry={reload} />;
  return <Queue initial={data} />;
}

function Queue({ initial }: { initial: ServiceReview[] }) {
  const [list, setList] = useState(initial);
  /** The service the note to the vendor is being written for. */
  const [mode, setMode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [note, setNote] = useState("");
  const [done, setDone] = useState<string | null>(null);
  /** The service whose full details are open in the pop-up. */
  const [viewing, setViewing] = useState<ServiceReview | null>(null);
  const askChanges = (s: ServiceReview) => {
    setViewing(null);
    setMode(s.id);
    setNote("");
    setErr("");
    requestAnimationFrame(() => document.getElementById(`note-${s.id}`)?.focus());
  };

  async function decide(s: ServiceReview, changes: boolean, message: string) {
    setBusy(true);
    setErr("");
    try {
      await api(`/admin/services/${s.id}/decision`, { method: "POST", body: changes ? { decision: "changes", note: note.trim() } : { decision: "approve" } });
    } catch (e) {
      setErr(errorText(e));
      return;
    } finally {
      setBusy(false);
    }
    setList((l) => l.filter((x) => x.id !== s.id));
    setViewing(null);
    setMode(null);
    setNote("");
    setDone(message);
  }

  if (!list.length) {
    return (
      <div className={cn(portalCard, "p-10 text-center")}>
        <CircleCheck className="mx-auto size-10 text-primary" />
        <p className="mt-2 text-[18px] font-extrabold text-ink">No services waiting</p>
        <p className="text-[14px] text-ink/80">New services from vendors will show here.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {done && (
        <p role="status" className="flex items-center gap-2 rounded-xl border-2 border-primary/30 bg-mint px-4 py-2.5 text-[14px] font-semibold text-ink">
          <Check className="size-4 text-primary" /> {done}
        </p>
      )}
      {err && <p role="alert" className="rounded-xl bg-red-50 px-4 py-2.5 text-[14px] font-semibold text-red-700">{err}</p>}
      {list.map((s) => {
        const open = mode === s.id;
        return (
          <section key={s.id} className={cn(portalCard, "overflow-hidden")}>
            <div className="flex flex-col gap-4 p-4 md:flex-row md:p-5">
              <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-xl bg-mint md:w-56">
                {s.photos[0] ? (
                  <a href={s.photos[0]} target="_blank" rel="noreferrer" aria-label="Open the cover photo">
                    <Image src={s.photos[0]} alt={s.title} fill sizes="224px" unoptimized className="object-cover" />
                  </a>
                ) : (
                  <ImageOff className="absolute inset-0 m-auto size-8 text-primary/50" aria-label="No photo" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold text-ink/80">
                  {s.business} · {s.vendor} · <span className="font-bold text-ink">{s.plan}</span> plan · sent {stampLabel(s.submitted)}
                </p>
                <h2 className="flex flex-wrap items-center gap-2 text-[20px] font-extrabold tracking-tight text-ink">
                  {s.title}
                  <span className={cn("rounded-full px-2.5 py-0.5 text-[12px] font-bold", s.edited ? "bg-sky-50 text-sky-700" : "bg-mint text-primary")}>{s.edited ? "Edited" : "New"}</span>
                </h2>
                <p className="text-[14px] font-semibold text-primary">{s.category}</p>
                <p className={cn("mt-2 whitespace-pre-line text-[14px] leading-6 text-ink/85", "line-clamp-3")}>{s.description}</p>
                <ul className="mt-3 flex flex-wrap gap-1.5">
                  {s.includes.map((t) => (
                    <li key={t} className="rounded-full border-2 border-primary/25 bg-mint px-2.5 py-0.5 text-[13px] font-semibold text-ink">
                      {t}
                    </li>
                  ))}
                </ul>
                <button type="button" onClick={() => setViewing(s)} className={cn(outlineBtn, "mt-3 h-9")}>
                  <Expand className="size-4" /> View all details{s.photos.length > 1 ? ` and ${s.photos.length} photos` : ""}
                </button>
              </div>
            </div>

            {open && (
              <div className="px-4 pb-1 md:px-5">
                <label htmlFor={`note-${s.id}`} className="text-[14px] font-bold text-ink">
                  What should the vendor change?
                </label>
                <textarea
                  id={`note-${s.id}`}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={3}
                  placeholder="Please add a clearer photo of your work."
                  className="mt-1.5 w-full rounded-lg border-2 border-line px-3 py-2 text-[14px] text-ink outline-none placeholder:text-ink/50 focus:border-primary"
                />
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 border-t-2 border-line bg-gray-50/60 px-4 py-3 md:px-5">
              {open ? (
                <>
                  <button type="button" onClick={() => setMode(null)} className={cn(outlineBtn, "h-9")}>
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={busy || note.trim().length < 10}
                    onClick={() => decide(s, true, `Changes asked for "${s.title}".`)}
                    className={cn(primaryBtn, "h-9 disabled:opacity-50")}
                  >
                    Send to Vendor
                  </button>
                </>
              ) : (
                <>
                  <button type="button" onClick={() => { setMode(s.id); setNote(""); setErr(""); }} className={cn(outlineBtn, "h-9")}>
                    <MessageSquareWarning className="size-4" /> Ask for Changes
                  </button>
                  <div className="flex-1" />
                  <button type="button" disabled={busy} onClick={() => decide(s, false, `"${s.title}" is now live.`)} className={cn(primaryBtn, "h-9 disabled:opacity-50")}>
                    <Check className="size-4" /> Approve
                  </button>
                </>
              )}
            </div>
          </section>
        );
      })}
      {viewing && <Details s={viewing} busy={busy} err={err} onClose={() => setViewing(null)} onChanges={() => askChanges(viewing)} onApprove={() => decide(viewing, false, `"${viewing.title}" is now live.`)} />}
    </div>
  );
}

/** Everything the vendor sent for one service, in a pop-up, with the same two decisions. */
function Details({ s, busy, err, onClose, onChanges, onApprove }: { s: ServiceReview; busy: boolean; err: string; onClose: () => void; onChanges: () => void; onApprove: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden"; // the page behind stays still
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-3 sm:p-6" role="dialog" aria-modal="true" aria-labelledby="service-title">
      <button type="button" aria-label="Close" className="absolute inset-0 bg-ink/60" onClick={onClose} />
      <div className="relative flex max-h-full w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b-2 border-line px-5 py-4">
          <div className="min-w-0">
            <p className="text-[13px] font-semibold text-ink/80">
              {s.business} · {s.vendor} · <span className="font-bold text-ink">{s.plan}</span> plan · sent {stampLabel(s.submitted)}
            </p>
            <h2 id="service-title" className="flex flex-wrap items-center gap-2 text-[22px] font-extrabold tracking-tight text-ink">
              {s.title}
              <span className={cn("rounded-full px-2.5 py-0.5 text-[12px] font-bold", s.edited ? "bg-sky-50 text-sky-700" : "bg-mint text-primary")}>{s.edited ? "Edited" : "New"}</span>
            </h2>
            <p className="text-[14px] font-semibold text-primary">{s.category}</p>
          </div>
          <button type="button" autoFocus onClick={onClose} aria-label="Close" className="grid size-10 shrink-0 place-items-center rounded-lg text-ink/70 hover:bg-gray-100">
            <X className="size-5" />
          </button>
        </div>

        <div className="space-y-5 overflow-y-auto px-5 py-5">
          {s.lastNote && (
            <p className="rounded-lg border-2 border-amber-200 bg-warning-soft px-3 py-2 text-[14px] text-ink">
              <b>You asked last time:</b> {s.lastNote}
            </p>
          )}

          <div>
            <p className="text-[14px] font-bold text-ink">Photos ({s.photos.length})</p>
            {s.photos.length ? (
              <ul className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {s.photos.map((p, i) => (
                  <li key={p} className="relative aspect-[4/3] overflow-hidden rounded-xl bg-mint">
                    <a href={p} target="_blank" rel="noreferrer" aria-label={`Open photo ${i + 1} full size`}>
                      <Image src={p} alt={`${s.title}, photo ${i + 1}`} fill sizes="(min-width:640px) 290px, 50vw" unoptimized className="object-cover transition hover:scale-[1.03]" />
                    </a>
                    {i === 0 && <span className="absolute left-2 top-2 rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-ink shadow">Cover</span>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-[14px] text-ink/70">No photos.</p>
            )}
          </div>

          <div>
            <p className="text-[14px] font-bold text-ink">Description</p>
            <p className="mt-1 whitespace-pre-line text-[14px] leading-6 text-ink/85">{s.description}</p>
          </div>

          {s.includes.length > 0 && (
            <div>
              <p className="text-[14px] font-bold text-ink">What it includes</p>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {s.includes.map((t) => (
                  <li key={t} className="rounded-full border-2 border-primary/25 bg-mint px-2.5 py-0.5 text-[13px] font-semibold text-ink">
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <dl className="grid gap-3 text-[14px] sm:grid-cols-2">
            <Fact icon={MapPin} label="Where the work is done" value={s.workPlaces.map((w) => workPlaces.find((p) => p.id === w)?.label ?? w).join(", ") || "Not given"} />
            <Fact icon={Clock} label="Usually takes" value={s.duration || "Not given"} />
            <Fact icon={Tag} label="Price level (a guide only)" value={priceLabel[s.priceLevel]} />
            <Fact icon={Phone} label="Vendor's mobile" value={s.phone || "Not given"} />
          </dl>

          <Link href={`/admin/vendors/${s.vendorId}`} className={cn(outlineBtn, "h-9")}>
            <UserRound className="size-4" /> Open vendor&apos;s details
          </Link>
        </div>

        {err && <p role="alert" className="border-t-2 border-red-100 bg-red-50 px-5 py-2.5 text-[14px] font-semibold text-red-700">{err}</p>}
        <div className="flex flex-wrap items-center gap-2 border-t-2 border-line bg-gray-50/60 px-5 py-3">
          <button type="button" onClick={onChanges} className={cn(outlineBtn, "h-10")}>
            <MessageSquareWarning className="size-4" /> Ask for Changes
          </button>
          <div className="flex-1" />
          <button type="button" disabled={busy} onClick={onApprove} className={cn(primaryBtn, "h-10 disabled:opacity-50")}>
            <Check className="size-4" /> Approve
          </button>
        </div>
      </div>
    </div>
  );
}

function Fact({ icon: Icon, label, value }: { icon: typeof Clock; label: string; value: string }) {
  return (
    <div className="rounded-lg border-2 border-line p-3">
      <dt className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wide text-ink/70">
        <Icon className="size-3.5" /> {label}
      </dt>
      <dd className="mt-1 font-semibold text-ink">{value}</dd>
    </div>
  );
}
