"use client";

import { useState } from "react";
import Link from "next/link";
import { CircleCheck, Eye, EyeOff, Flag, Search, Star } from "lucide-react";
import { Dropdown } from "@/components/dropdown";
import { LoadState, outlineBtn, portalCard, primaryBtn } from "@/components/portal-ui";
import { api } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import { dateLabel, errorText, hideReasons, type AdminReview, type ReviewState } from "@/lib/admin-api";
import { cn } from "@/lib/utils";

type Tab = "Reported" | "Live" | "Hidden";

function Stars({ n }: { n: number }) {
  return (
    <span className="inline-flex gap-0.5" aria-label={`${n} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={cn("size-4", i <= n ? "fill-amber-400 text-amber-400" : "fill-gray-200 text-gray-200")} />
      ))}
    </span>
  );
}

const stateStyle: Record<ReviewState, string> = {
  Live: "bg-mint text-primary",
  Reported: "bg-warning-soft text-amber-800",
  Hidden: "bg-gray-100 text-ink/80",
};

export function ReviewDesk() {
  const { data, error, reload } = useApi<AdminReview[]>("/admin/reviews");
  if (!data) return <LoadState error={error} onRetry={reload} />;
  return <Desk initial={data} />;
}

/** Saves a decision (POST /admin/reviews/:id/<path>), then shows the review as changed. Throws the message on failure. */
type Update = (id: string, path: "hide" | "keep" | "show", body: object | undefined, patch: Partial<AdminReview>, msg: string) => Promise<void>;

function Desk({ initial }: { initial: AdminReview[] }) {
  const [list, setList] = useState(initial);
  const [tab, setTab] = useState<Tab>("Reported");
  const [q, setQ] = useState("");
  const [notice, setNotice] = useState("");

  const s = q.trim().toLowerCase();
  const rows = list.filter((r) => r.state === tab && (!s || [r.customer, r.vendor, r.text].some((x) => x.toLowerCase().includes(s))));

  const update: Update = async (id, path, body, patch, msg) => {
    await api(`/admin/reviews/${id}/${path}`, { method: "POST", body });
    setList((all) => all.map((r) => (r.id === id ? { ...r, ...patch } : r)));
    setNotice(msg);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 md:flex-row md:items-center">
        <div className="flex flex-wrap gap-2" role="tablist">
          {(["Reported", "Live", "Hidden"] as Tab[]).map((t) => {
            const n = list.filter((r) => r.state === t).length;
            return (
              <button
                key={t}
                role="tab"
                aria-selected={tab === t}
                onClick={() => { setTab(t); setNotice(""); }}
                className={cn(
                  "inline-flex h-9 items-center gap-1.5 rounded-full border-2 px-3.5 text-[14px] font-bold transition",
                  tab === t ? "border-primary bg-primary text-white" : "border-line bg-white text-ink hover:border-primary/40",
                )}
              >
                {t === "Reported" ? "To Check" : t}
                <span className={cn("rounded-full px-1.5 text-[12px]", tab === t ? "bg-white/20" : t === "Reported" && n ? "bg-amber-100 text-amber-800" : "bg-gray-100")}>{n}</span>
              </button>
            );
          })}
        </div>
        <div className="relative md:ml-auto md:w-[300px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink/60" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search customer, vendor or words"
            aria-label="Search reviews"
            className="h-10 w-full rounded-lg border-2 border-line bg-white pl-9 pr-3 text-[14px] text-ink outline-none placeholder:text-ink/50 focus:border-primary"
          />
        </div>
      </div>

      {notice && (
        <p role="status" className="flex items-center gap-1.5 text-[14px] font-semibold text-primary">
          <CircleCheck className="size-4" /> {notice}
        </p>
      )}

      {rows.length === 0 && (
        <div className={cn(portalCard, "p-8 text-center text-[14px] text-ink/80")}>{tab === "Reported" ? "Nothing to check. All clear." : "No reviews here."}</div>
      )}

      {rows.map((r) => (
        <ReviewCard key={r.id} r={r} update={update} />
      ))}
    </div>
  );
}

function ReviewCard({ r, update }: { r: AdminReview; update: Update }) {
  const [hiding, setHiding] = useState(false);
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function run(...args: Parameters<Update>) {
    setBusy(true);
    setError("");
    try {
      await update(...args);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  function hide() {
    if (!reason) return setError("Choose why you are hiding it.");
    const hiddenReason = note.trim() ? `${reason}: ${note.trim()}` : reason;
    return run(r.id, "hide", { reason, ...(note.trim() && { note: note.trim() }) }, { state: "Hidden", hiddenReason }, `Review by ${r.customer} is hidden. The customer got a notice with the reason.`);
  }

  return (
    <article className={cn(portalCard, "p-4")}>
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[15px] text-ink">
            <span className="font-bold">{r.customer}</span> <span className="text-ink/70">reviewed</span>{" "}
            <Link href={`/admin/vendors/${r.vendorId}`} className="font-bold text-primary hover:underline">{r.vendor}</Link>
          </p>
          <p className="text-[13px] text-ink/80">
            {dateLabel(r.date)} · booking{" "}
            <Link href={`/admin/bookings?open=${r.job}`} className="font-semibold text-primary hover:underline">
              {r.jobId}
            </Link>
          </p>
        </div>
        <Stars n={r.rating} />
        <span className={cn("rounded-full px-2.5 py-0.5 text-[12px] font-bold", stateStyle[r.state])}>{r.state === "Reported" ? "To check" : r.state}</span>
      </div>

      <p className="mt-3 rounded-lg bg-gray-50 px-3 py-2 text-[15px] leading-6 text-ink">&ldquo;{r.text}&rdquo;</p>

      {r.flag && r.state === "Reported" && (
        <p className="mt-2 flex items-start gap-2 text-[13px] font-semibold text-amber-900">
          <Flag className="mt-0.5 size-4 shrink-0" /> {r.flag}
        </p>
      )}
      {r.state === "Hidden" && r.hiddenReason && <p className="mt-2 text-[13px] text-ink/80"><span className="font-bold text-ink">Hidden because:</span> {r.hiddenReason}</p>}

      {hiding ? (
        <div className="mt-3 space-y-2 rounded-xl border-2 border-line bg-gray-50 p-3">
          <p className="text-[14px] font-bold text-ink">Hide this review</p>
          <div className="grid gap-2 md:grid-cols-[260px_1fr]">
            <Dropdown value={reason} onChange={(v) => { setReason(v); setError(""); }} options={[...hideReasons]} placeholder="Choose a reason" aria-label="Reason" />
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Note for the record (optional)"
              aria-label="Note"
              className="h-11 rounded-lg border-2 border-line bg-white px-3 text-[14px] text-ink outline-none focus:border-primary"
            />
          </div>
          {error && <p className="text-[13px] font-semibold text-red-700">{error}</p>}
          <div className="flex gap-2">
            <button type="button" onClick={() => { setHiding(false); setError(""); }} className={cn(outlineBtn, "h-9 px-3")}>Cancel</button>
            <button type="button" disabled={busy} onClick={hide} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-red-600 px-3 text-[14px] font-bold text-white hover:bg-red-700">
              <EyeOff className="size-4" /> Hide Review
            </button>
          </div>
        </div>
      ) : (
        <>
          {error && <p className="mt-2 text-[13px] font-semibold text-red-700">{error}</p>}
          <div className="mt-3 flex flex-wrap gap-2 border-t-2 border-line pt-3">
            {r.state === "Reported" && (
              <button type="button" disabled={busy} onClick={() => run(r.id, "keep", undefined, { state: "Live", flag: null }, `Review by ${r.customer} stays on the profile. The vendor was told.`)} className={cn(primaryBtn, "h-9 px-3")}>
                <CircleCheck className="size-4" /> Keep It
              </button>
            )}
            {r.state !== "Hidden" && (
              <button type="button" onClick={() => setHiding(true)} className={cn(outlineBtn, "h-9 px-3 hover:border-red-600 hover:text-red-700")}>
                <EyeOff className="size-4" /> Hide
              </button>
            )}
            {r.state === "Hidden" && (
              <button type="button" disabled={busy} onClick={() => run(r.id, "show", undefined, { state: "Live", hiddenReason: null, flag: null }, `Review by ${r.customer} is showing again.`)} className={cn(outlineBtn, "h-9 px-3")}>
                <Eye className="size-4" /> Show Again
              </button>
            )}
          </div>
        </>
      )}
    </article>
  );
}
