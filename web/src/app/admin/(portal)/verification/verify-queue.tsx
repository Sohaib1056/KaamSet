"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, CircleCheck, ExternalLink, FileText, ShieldCheck, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import { errorText, stampLabel, type VerifyRequest } from "@/lib/admin-api";
import { LoadState, outlineBtn, portalCard, primaryBtn } from "@/components/portal-ui";

const checklist: Record<number, string[]> = {
  2: ["Name on CNIC matches the account", "CNIC photo is clear and not expired", "Face photo matches the CNIC"],
  3: ["Bill is less than 3 months old", "Address is in the vendor's service area", "Name matches, or the vendor explained why not"],
  4: ["Certificate looks real and readable", "Called both references", "References confirm the work"],
};

export function VerifyQueue() {
  const { data, error, reload } = useApi<VerifyRequest[]>("/admin/verification");
  if (!data) return <LoadState error={error} onRetry={reload} />;
  return <Queue initial={data} />;
}

function Queue({ initial }: { initial: VerifyRequest[] }) {
  const [list, setList] = useState(initial);
  const [selected, setSelected] = useState(initial[0]?.id ?? "");
  const [reason, setReason] = useState("");
  const [rejecting, setRejecting] = useState(false);
  const [ticks, setTicks] = useState<string[]>([]);
  const [done, setDone] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const current = list.find((r) => r.id === selected);
  const items = current ? checklist[current.level] ?? [] : [];

  async function decide(path: "approve" | "reject", message: string) {
    if (!current) return;
    setBusy(true);
    setErr("");
    try {
      await api(`/admin/verification/${current.id}/${path}`, { method: "POST", body: path === "reject" ? { reason: reason.trim() } : undefined });
    } catch (e) {
      setErr(errorText(e));
      return;
    } finally {
      setBusy(false);
    }
    const rest = list.filter((r) => r.id !== current.id);
    setList(rest);
    setSelected(rest[0]?.id ?? "");
    setReason("");
    setRejecting(false);
    setTicks([]);
    setDone(message);
  }

  if (!list.length) {
    return (
      <div className={cn(portalCard, "p-10 text-center")}>
        <CircleCheck className="mx-auto size-10 text-primary" />
        <p className="mt-2 text-[18px] font-extrabold text-ink">All checks done</p>
        <p className="text-[14px] text-ink/80">New documents from vendors will show here.</p>
      </div>
    );
  }

  return (
    <>
      {done && (
        <p role="status" className="mb-4 flex items-center gap-2 rounded-xl border-2 border-primary/30 bg-mint px-4 py-2.5 text-[14px] font-semibold text-ink">
          <Check className="size-4 text-primary" /> {done}
        </p>
      )}
      <div className="grid gap-4 xl:grid-cols-[320px_1fr]">
        <ul className={cn(portalCard, "self-start overflow-hidden")}>
          {list.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                onClick={() => {
                  setSelected(r.id);
                  setTicks([]);
                  setRejecting(false);
                  setDone(null);
                  requestAnimationFrame(() => { if (window.innerWidth < 1280) document.getElementById("verify-detail")?.scrollIntoView({ behavior: "smooth", block: "start" }); });
                }}
                className={cn(
                  "flex w-full items-start gap-3 border-l-4 px-4 py-3 text-left transition",
                  r.id === selected ? "border-primary bg-mint" : "border-transparent hover:bg-gray-50",
                )}
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white text-[14px] font-extrabold text-primary ring-2 ring-primary/20">{r.level}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-bold text-ink">{r.business}</span>
                  <span className="block text-[13px] text-ink/80">{r.levelName}</span>
                  <span className="block text-[12px] font-semibold text-ink/70">{stampLabel(r.submitted)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>

        {current && (
          <section id="verify-detail" className={cn(portalCard, "min-w-0 scroll-mt-20 p-4 md:p-5")}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[12px] font-bold uppercase tracking-wide text-ink/70">
                  Level {current.level} · {current.levelName}
                </p>
                <h2 className="text-[22px] font-extrabold tracking-tight text-ink">{current.business}</h2>
                <p className="text-[14px] text-ink/80">
                  {current.vendor} · {current.phone} · sent {stampLabel(current.submitted)}
                </p>
              </div>
              <Link href={`/admin/vendors/${current.vendorId}`} className={cn(outlineBtn, "h-9")}>
                Vendor Profile <ExternalLink className="size-3.5" />
              </Link>
            </div>

            <p className="mt-5 text-[14px] font-bold text-ink">Documents</p>
            <ul className="mt-2 grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(240px,1fr))]">
              {current.files.map((f) => (
                <li key={f.id} className="flex items-center gap-3 rounded-xl border-2 border-line p-3">
                  <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-gray-100 text-ink/70">
                    <FileText className="size-6" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-bold text-ink">{f.label}</span>
                    <span className="block text-[12px] text-ink/70">Private file</span>
                  </span>
                  <a href={`/api/v1/admin/verification/files/${f.id}`} target="_blank" rel="noreferrer" className="text-[13px] font-bold text-primary hover:underline">
                    Open
                  </a>
                </li>
              ))}
            </ul>

            {current.files.length === 0 && <p className="mt-2 text-[14px] text-ink/70">No documents with this level.</p>}
            {current.note && (
              <>
                <p className="mt-5 text-[14px] font-bold text-ink">What the vendor wrote</p>
                <p className="mt-2 whitespace-pre-line rounded-xl border-2 border-line p-3 text-[14px] text-ink">{current.note}</p>
              </>
            )}

            <p className="mt-5 text-[14px] font-bold text-ink">Before you approve</p>
            <ul className="mt-2 space-y-2">
              {items.map((t) => {
                const on = ticks.includes(t);
                return (
                  <li key={t}>
                    <button
                      type="button"
                      aria-pressed={on}
                      onClick={() => setTicks(on ? ticks.filter((x) => x !== t) : [...ticks, t])}
                      className={cn("flex w-full items-center gap-3 rounded-xl border-2 px-3 py-2.5 text-left text-[14px] font-semibold transition", on ? "border-primary bg-mint text-ink" : "border-line text-ink hover:border-primary/40")}
                    >
                      <span className={cn("grid size-5 shrink-0 place-items-center rounded-md border-2", on ? "border-primary bg-primary text-white" : "border-ink/30")}>
                        {on && <Check className="size-3.5" strokeWidth={3} />}
                      </span>
                      {t}
                    </button>
                  </li>
                );
              })}
            </ul>

            {rejecting && (
              <div className="mt-4">
                <label className="text-[14px] font-bold text-ink" htmlFor="reason">
                  Tell the vendor what to fix
                </label>
                <textarea
                  id="reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  rows={3}
                  placeholder="The bill is older than 3 months. Please send a recent one."
                  className="mt-1.5 w-full rounded-lg border-2 border-line px-3 py-2 text-[14px] text-ink outline-none placeholder:text-ink/50 focus:border-primary"
                />
              </div>
            )}

            <div className="mt-5 flex flex-wrap gap-2 border-t-2 border-line pt-4">
              {rejecting ? (
                <>
                  <button type="button" onClick={() => setRejecting(false)} className={outlineBtn}>
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={busy || reason.trim().length < 10}
                    onClick={() => decide("reject", `Sent back to ${current.business} with your note.`)}
                    className={cn(primaryBtn, "bg-red-600 hover:bg-red-700 disabled:opacity-50")}
                  >
                    <X className="size-4" /> Send Back
                  </button>
                </>
              ) : (
                <>
                  <button type="button" onClick={() => setRejecting(true)} className={outlineBtn}>
                    <X className="size-4" /> Reject
                  </button>
                  <button
                    type="button"
                    disabled={busy || ticks.length < items.length}
                    onClick={() => decide("approve", `Level ${current.level} approved for ${current.business}. Badge added.`)}
                    className={cn(primaryBtn, "disabled:opacity-50")}
                  >
                    <ShieldCheck className="size-4" /> Approve Level {current.level}
                  </button>
                </>
              )}
            </div>
            {err && <p role="alert" className="mt-2 text-[14px] font-semibold text-red-600">{err}</p>}
            {!rejecting && ticks.length < items.length && <p className="mt-2 text-[13px] text-ink/70">Tick every check to approve.</p>}
          </section>
        )}
      </div>
    </>
  );
}
