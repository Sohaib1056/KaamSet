"use client";

import { useState } from "react";
import Link from "next/link";
import { CircleCheck, Flag, MessageSquareReply, Pencil, Star } from "lucide-react";
import { Dropdown } from "@/components/dropdown";
import { LoadState, outlineBtn, portalCard, primaryBtn } from "@/components/portal-ui";
import { api, ApiError } from "@/lib/api";
import { dayLabel } from "@/lib/bookings";
import { useRealtime } from "@/lib/realtime";
import { useApi } from "@/lib/use-api";
import { reviewReportReasons, type VendorReview } from "@/lib/vendor-stats";
import { cn } from "@/lib/utils";

type Filter = "all" | "no-reply" | "low";

export function Stars({ n, size = "size-4" }: { n: number; size?: string }) {
  return (
    <span className="inline-flex gap-0.5" aria-label={`${n} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={cn(size, i <= n ? "fill-amber-400 text-amber-400" : "fill-gray-200 text-gray-200")} />
      ))}
    </span>
  );
}

export function ReviewList() {
  const { data, setData, error, reload } = useApi<VendorReview[]>("/vendor/reviews");
  useRealtime("notification:new", reload);
  if (!data) return <LoadState error={error} onRetry={reload} />;
  return <Reviews reviews={data} onSaved={(saved) => setData((all) => all?.map((x) => (x.id === saved.id ? saved : x)) ?? null)} />;
}

function Reviews({ reviews, onSaved }: { reviews: VendorReview[]; onSaved: (r: VendorReview) => void }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [notice, setNotice] = useState("");

  const count = reviews.length;
  const avg = count ? reviews.reduce((s, r) => s + r.rating, 0) / count : 0;
  const noReply = reviews.filter((r) => !r.reply).length;
  const list = reviews.filter((r) => (filter === "no-reply" ? !r.reply : filter === "low" ? r.rating <= 3 : true));

  const update = (saved: VendorReview, msg: string) => {
    onSaved(saved);
    setNotice(msg);
  };

  const tabs: { id: Filter; label: string; n: number }[] = [
    { id: "all", label: "All", n: count },
    { id: "no-reply", label: "Not replied", n: noReply },
    { id: "low", label: "3 stars or less", n: reviews.filter((r) => r.rating <= 3).length },
  ];

  return (
    <div className="grid gap-4 xl:grid-cols-[300px_1fr]">
      {/* Summary */}
      <aside className={cn(portalCard, "h-fit p-4 md:p-5")}>
        <p className="text-[14px] font-bold text-ink/80">Your rating</p>
        <p className="mt-1 flex items-end gap-2">
          <span className="text-[40px] font-extrabold leading-none text-ink">{avg.toFixed(1)}</span>
          <span className="pb-1 text-[14px] text-ink/80">from {count} reviews</span>
        </p>
        <div className="mt-2"><Stars n={Math.round(avg)} size="size-5" /></div>
        <ul className="mt-4 space-y-1.5">
          {[5, 4, 3, 2, 1].map((s) => {
            const n = reviews.filter((r) => r.rating === s).length;
            return (
              <li key={s} className="flex items-center gap-2 text-[13px] text-ink">
                <span className="w-3 font-bold">{s}</span>
                <Star className="size-3.5 fill-amber-400 text-amber-400" />
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100">
                  <span className="block h-full rounded-full bg-amber-400" style={{ width: `${count ? (n / count) * 100 : 0}%` }} />
                </span>
                <span className="w-4 text-right text-ink/80">{n}</span>
              </li>
            );
          })}
        </ul>
        <div className="mt-4 rounded-xl bg-mint/60 p-3 text-[13px] text-ink/85">
          <p className="font-bold text-ink">Tips for replies</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-4">
            <li>Thank the customer by name.</li>
            <li>For a low rating, say how you fixed it.</li>
            <li>Never share phone numbers or argue.</li>
          </ul>
        </div>
      </aside>

      <section className="space-y-3">
        <div className="flex gap-2 overflow-x-auto [scrollbar-width:none] sm:flex-wrap [&::-webkit-scrollbar]:hidden [&>button]:shrink-0" role="tablist">
          {tabs.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={filter === t.id}
              onClick={() => setFilter(t.id)}
              className={cn(
                "inline-flex h-9 items-center gap-1.5 rounded-full border-2 px-3.5 text-[14px] font-bold transition",
                filter === t.id ? "border-primary bg-primary text-white" : "border-line bg-white text-ink hover:border-primary/40",
              )}
            >
              {t.label} <span className={cn("rounded-full px-1.5 text-[12px]", filter === t.id ? "bg-white/20" : "bg-gray-100")}>{t.n}</span>
            </button>
          ))}
        </div>

        {notice && (
          <p role="status" className="flex items-center gap-1.5 text-[14px] font-semibold text-primary">
            <CircleCheck className="size-4" /> {notice}
          </p>
        )}

        {list.length === 0 && <div className={cn(portalCard, "p-8 text-center text-[14px] text-ink/80")}>No reviews here. Nice work!</div>}

        {list.map((r) => (
          <ReviewCard key={r.id} r={r} onUpdate={update} />
        ))}
      </section>
    </div>
  );
}

function ReviewCard({ r, onUpdate }: { r: VendorReview; onUpdate: (saved: VendorReview, msg: string) => void }) {
  const [mode, setMode] = useState<"view" | "reply" | "report">("view");
  const [text, setText] = useState(r.reply ?? "");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function post(action: "reply" | "report", body: object, msg: string) {
    setBusy(true);
    setError("");
    try {
      onUpdate(await api<VendorReview>(`/vendor/reviews/${r.id}/${action}`, { method: "POST", body }), msg);
      setMode("view");
    } catch (e) {
      setError(e instanceof ApiError ? (Object.values(e.fields)[0] ?? e.message) : "Could not save. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function saveReply() {
    const t = text.trim();
    if (t.length < 10) return setError("Write at least 10 letters.");
    if (/\d{10,}/.test(t.replace(/[\s-]/g, ""))) return setError("Do not share phone numbers in replies.");
    void post("reply", { text: t }, `Reply to ${r.customer} is now on your profile.`);
  }

  function sendReport() {
    if (!reason) return setError("Choose a reason.");
    void post("report", { reason }, "Sent to the KaamSet team. The review stays up until we decide.");
  }

  return (
    <article className={cn(portalCard, "p-4")}>
      <div className="flex flex-wrap items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-mint text-[13px] font-bold text-primary">
          {r.customer.split(" ").map((w) => w[0]).join("")}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-bold text-ink">{r.customer}</p>
          <p className="text-[13px] text-ink/80">
            {r.service} · {dayLabel(r.createdAt)} · <Link href={`/vendor/requests/${r.job}`} className="font-semibold text-primary hover:underline">J-{r.job}</Link>
          </p>
        </div>
        <Stars n={r.rating} />
      </div>
      <p className="mt-3 text-[15px] leading-6 text-ink">&ldquo;{r.text}&rdquo;</p>

      {r.reply && mode !== "reply" && (
        <div className="mt-3 rounded-xl border-l-4 border-primary bg-mint/50 px-3 py-2">
          <p className="text-[12px] font-bold uppercase tracking-wide text-primary">Your reply</p>
          <p className="text-[14px] text-ink">{r.reply}</p>
        </div>
      )}

      {r.reported && (
        <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-[12px] font-bold text-amber-800">
          <Flag className="size-3.5" /> Sent to the team for checking
        </p>
      )}

      {mode === "reply" && (
        <div className="mt-3 space-y-2">
          <textarea
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setError("");
            }}
            rows={3}
            maxLength={600}
            placeholder={`Thank you ${r.customer.split(" ")[0]}...`}
            className="w-full rounded-lg border-2 border-line px-3 py-2 text-[14px] text-ink outline-none focus:border-primary"
            aria-label="Your reply"
          />
          <div className="flex flex-wrap items-center gap-2">
            {error && <span className="mr-auto text-[13px] font-semibold text-red-700">{error}</span>}
            <span className="ml-auto text-[12px] text-ink/60">{text.length}/600</span>
            <button type="button" onClick={() => { setMode("view"); setError(""); setText(r.reply ?? ""); }} className={cn(outlineBtn, "h-9 px-3")}>Cancel</button>
            <button type="button" disabled={busy} onClick={saveReply} className={cn(primaryBtn, "h-9 px-3 disabled:opacity-60")}>Post Reply</button>
          </div>
        </div>
      )}

      {mode === "report" && (
        <div className="mt-3 space-y-2 rounded-xl border-2 border-amber-200 bg-amber-50/60 p-3">
          <p className="text-[14px] font-bold text-ink">Why should we check this review?</p>
          <p className="text-[13px] text-ink/80">We only remove reviews that break the rules. A low rating alone is not a reason.</p>
          <div className="max-w-xs">
            <Dropdown value={reason} onChange={(v) => { setReason(v); setError(""); }} options={reviewReportReasons} placeholder="Choose a reason" aria-label="Reason" />
          </div>
          {error && <p className="text-[13px] font-semibold text-red-700">{error}</p>}
          <div className="flex gap-2">
            <button type="button" onClick={() => { setMode("view"); setError(""); }} className={cn(outlineBtn, "h-9 px-3")}>Cancel</button>
            <button type="button" disabled={busy} onClick={sendReport} className={cn(primaryBtn, "h-9 px-3 disabled:opacity-60")}>Send to Team</button>
          </div>
        </div>
      )}

      {mode === "view" && (
        <div className="mt-3 flex flex-wrap gap-2 border-t-2 border-line pt-3">
          <button type="button" onClick={() => setMode("reply")} className={cn(r.reply ? outlineBtn : primaryBtn, "h-9 px-3")}>
            {r.reply ? <><Pencil className="size-4" /> Edit reply</> : <><MessageSquareReply className="size-4" /> Reply</>}
          </button>
          {!r.reported && (
            <button type="button" onClick={() => setMode("report")} className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-[14px] font-semibold text-ink/70 hover:bg-gray-100 hover:text-ink">
              <Flag className="size-4" /> Report Review
            </button>
          )}
        </div>
      )}
    </article>
  );
}
