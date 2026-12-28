"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Ban, Calendar, CalendarCheck, ClipboardList, Flag, MapPin, Phone, RotateCcw, Star } from "lucide-react";
import { CardTitle, LoadState, outlineBtn, portalCard, primaryBtn } from "@/components/portal-ui";
import { api } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import { agoLabel, dateLabel, errorText, type AdminCustomerDetail } from "@/lib/admin-api";
import { cn } from "@/lib/utils";

const statusTone: Record<string, string> = {
  Requested: "bg-warning-soft text-amber-800",
  Confirmed: "bg-mint text-primary",
  "In progress": "bg-sky-50 text-sky-700",
  Completed: "bg-gray-100 text-ink",
  Cancelled: "bg-red-50 text-red-700",
};

const complaintState = { open: "Open", in_review: "In review", resolved: "Resolved" };

export function CustomerDetail() {
  const { id } = useParams<{ id: string }>();
  const { data, setData, error, reload } = useApi<AdminCustomerDetail>(`/admin/customers/${encodeURIComponent(id)}`);
  if (!data) return <LoadState error={error} onRetry={reload} />;
  return <Detail c={data} onChange={(next) => setData(() => next)} />;
}

function Detail({ c, onChange }: { c: AdminCustomerDetail; onChange: (c: AdminCustomerDetail) => void }) {
  const { state, related } = c;
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function act(path: "block" | "unblock", message: string) {
    setBusy(true);
    setError("");
    try {
      onChange(await api<AdminCustomerDetail>(`/admin/customers/${c.id}/${path}`, { method: "POST", body: path === "block" ? { reason: reason.trim() } : undefined }));
      setConfirming(false);
      setNotice(message);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  function block() {
    if (reason.trim().length < 10) return setError("Write the reason (at least 10 letters). It is kept in the record.");
    return act("block", `${c.name} is blocked and signed out. They cannot book or post needs.`);
  }

  return (
    <div className="space-y-4">
      <section className={cn(portalCard, "p-4 md:p-5")}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-mint text-[20px] font-extrabold text-primary">
            {c.name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("")}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[24px] font-extrabold leading-tight tracking-tight text-ink">{c.name}</h2>
              <span className={cn("rounded-full px-2.5 py-0.5 text-[12px] font-bold", state === "Active" ? "bg-mint text-primary" : "bg-red-50 text-red-700")}>{state}</span>
            </div>
            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[14px] text-ink/85">
              <span className="inline-flex items-center gap-1"><Phone className="size-3.5" /> {c.phone || "No phone"}</span>
              <span>{c.email}</span>
              <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" /> {c.area}</span>
              <span className="inline-flex items-center gap-1"><Calendar className="size-3.5" /> Joined {dateLabel(c.joined)}</span>
              <span>Last active {c.lastActive ? agoLabel(c.lastActive).toLowerCase() : "not yet"}</span>
            </div>
          </div>
          {state === "Active" ? (
            !confirming && (
              <button type="button" onClick={() => setConfirming(true)} className={cn(outlineBtn, "hover:border-red-600 hover:text-red-700")}>
                <Ban className="size-4" /> Block Customer
              </button>
            )
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={() => act("unblock", `${c.name} can use KaamSet again.`)}
              className={primaryBtn}
            >
              <RotateCcw className="size-4" /> Unblock
            </button>
          )}
        </div>

        {confirming && (
          <div className="mt-4 space-y-2 rounded-xl border-2 border-red-200 bg-red-50 p-3">
            <label className="block">
              <span className="text-[14px] font-bold text-ink">Why are you blocking {c.name.split(" ")[0]}?</span>
              <textarea
                rows={2}
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);
                  setError("");
                }}
                placeholder="Three complaints of rude behaviour with professionals."
                className="mt-1 w-full rounded-lg border-2 border-line bg-white px-3 py-2 text-[14px] text-ink outline-none focus:border-primary"
              />
            </label>
            {error && <p className="text-[13px] font-semibold text-red-700">{error}</p>}
            <div className="flex gap-2">
              <button type="button" onClick={() => setConfirming(false)} className={outlineBtn}>Cancel</button>
              <button type="button" disabled={busy} onClick={block} className={cn(primaryBtn, "bg-red-600 hover:bg-red-700")}>Yes, Block</button>
            </div>
          </div>
        )}
        {!confirming && error && <p className="mt-3 text-[13px] font-semibold text-red-700">{error}</p>}
        {state === "Blocked" && c.stateReason && <p className="mt-3 rounded-lg bg-red-50 p-3 text-[14px] text-red-800">Blocked: {c.stateReason}</p>}
      </section>

      {notice && <p role="status" className="rounded-xl border-2 border-primary/30 bg-mint px-4 py-3 text-[14px] font-semibold text-ink">{notice}</p>}

      <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[
          { icon: CalendarCheck, label: "Bookings", value: c.bookings },
          { icon: ClipboardList, label: "Posted needs", value: c.jobPosts },
          { icon: Star, label: "Reviews written", value: c.reviews },
          { icon: Flag, label: "Complaints about them", value: c.complaints },
        ].map(({ icon: Icon, label, value }) => (
          <div key={label} className={cn(portalCard, "flex items-center gap-3 p-4")}>
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-mint text-primary"><Icon className="size-5" /></span>
            <span>
              <span className="block text-[22px] font-extrabold leading-none text-ink">{value}</span>
              <span className="mt-1 block text-[13px] font-semibold text-ink/80">{label}</span>
            </span>
          </div>
        ))}
      </section>

      <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
        <section className={portalCard}>
          <div className="border-b-2 border-line px-4 py-3">
            <CardTitle icon={CalendarCheck} title="Recent Bookings" />
          </div>
          {c.history.length ? (
            <ul className="divide-y-2 divide-line">
              {c.history.map((h) => (
                <li key={h.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-ink">{h.service}</p>
                    <p className="text-[13px] text-ink/80">{h.vendor} · {dateLabel(h.date)} · <Link href={`/admin/bookings?open=${h.number}`} className="font-semibold text-primary hover:underline">{h.id}</Link></p>
                  </div>
                  <span className={cn("rounded-full px-2.5 py-0.5 text-[12px] font-bold", statusTone[h.status] ?? "bg-gray-100 text-ink")}>{h.status}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="p-6 text-center text-[14px] text-ink/80">No bookings yet.</p>
          )}
        </section>

        <section className={cn(portalCard, "p-4")}>
          <CardTitle icon={Flag} title="Complaints" subtitle="Made by or about this customer" />
          {related.length ? (
            <ul className="mt-3 space-y-2">
              {related.map((r) => (
                <li key={r.id}>
                  <Link href={`/admin/complaints?open=${r.number}`} className="block rounded-xl border-2 border-line p-3 transition hover:border-primary/50">
                    <p className="text-[14px] font-bold text-ink">{r.reason}</p>
                    <p className="text-[12px] text-ink/75">{r.id} · {dateLabel(r.date)} · {complaintState[r.state]} · {r.raisedByThem ? "made by them" : "about them"}</p>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-[14px] text-ink/80">No complaints.</p>
          )}
        </section>
      </div>
    </div>
  );
}
