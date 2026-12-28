"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { BadgeCheck, Ban, Calendar, Check, Crown, MapPin, Phone, RotateCcw, Wrench } from "lucide-react";
import { Dropdown } from "@/components/dropdown";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import { dateLabel, errorText, type AdminVendorDetail, type PlanName } from "@/lib/admin-api";
import { CardTitle, LoadState, outlineBtn, portalCard, primaryBtn } from "@/components/portal-ui";
import { useAdminMe } from "../../admin-shell";
import { planTone } from "../vendor-table";

const levels = ["Mobile and email", "Identity", "Address or business", "Skills and experience"];
const serviceState = { under_review: "Waiting for approval", live: "Live", paused: "Paused", changes_needed: "Changes asked" };

export function VendorDetail() {
  const { id } = useParams<{ id: string }>();
  const { data, setData, error, reload } = useApi<AdminVendorDetail>(`/admin/vendors/${encodeURIComponent(id)}`);
  if (!data) return <LoadState error={error} onRetry={reload} />;
  return <Detail vendor={data} onChange={(v) => setData(() => v)} />;
}

function Detail({ vendor, onChange }: { vendor: AdminVendorDetail; onChange: (v: AdminVendorDetail) => void }) {
  const isOwner = useAdminMe().role === "Owner";
  const { state, plan } = vendor;
  const [newPlan, setNewPlan] = useState<string>(vendor.plan);
  const [saved, setSaved] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function act(path: string, body?: object) {
    setBusy(true);
    setErr("");
    try {
      onChange(await api<AdminVendorDetail>(`/admin/vendors/${vendor.id}/${path}`, { method: "POST", body }));
      return true;
    } catch (e) {
      setErr(errorText(e));
      return false;
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <section className={cn(portalCard, "flex flex-col gap-4 p-4 sm:flex-row sm:items-center md:p-5")}>
        <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-mint text-[22px] font-extrabold text-primary">{vendor.business.charAt(0)}</span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-[24px] font-extrabold leading-tight tracking-tight text-ink">{vendor.business}</h2>
            <span className={cn("rounded-full px-2.5 py-0.5 text-[12px] font-bold", planTone[plan])}>{plan}</span>
            <span className={cn("rounded-full px-2.5 py-0.5 text-[12px] font-bold", state === "Active" ? "bg-mint text-primary" : "bg-red-50 text-red-700")}>{state}</span>
          </div>
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[14px] text-ink/85">
            <span>{vendor.name}</span>
            <span className="inline-flex items-center gap-1">
              <Phone className="size-3.5" /> {vendor.phone}
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3.5" /> {vendor.area}
            </span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="size-3.5" /> Joined {dateLabel(vendor.joined)}
            </span>
          </div>
        </div>
        {state === "Active" ? (
          confirming ? (
            <div className="flex w-full flex-col gap-2 sm:w-[340px]">
              <input
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Why? The vendor is told this reason."
                aria-label="Reason for suspending"
                className="h-10 rounded-lg border-2 border-line px-3 text-[14px] outline-none focus:border-primary"
              />
              <div className="flex gap-2">
                <button type="button" onClick={() => setConfirming(false)} className={cn(outlineBtn, "flex-1")}>
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={busy || reason.trim().length < 5}
                  onClick={async () => {
                    if (await act("suspend", { reason: reason.trim() })) setConfirming(false);
                  }}
                  className={cn(primaryBtn, "flex-1 bg-red-600 hover:bg-red-700 disabled:opacity-50")}
                >
                  Yes, Suspend
                </button>
              </div>
            </div>
          ) : (
            <button type="button" onClick={() => setConfirming(true)} className={cn(outlineBtn, "hover:border-red-300 hover:text-red-600")}>
              <Ban className="size-4" /> Suspend Vendor
            </button>
          )
        ) : (
          <button type="button" disabled={busy} onClick={() => act("restore")} className={outlineBtn}>
            <RotateCcw className="size-4" /> Restore Vendor
          </button>
        )}
      </section>
      {err && <p role="alert" className="text-[14px] font-semibold text-red-600">{err}</p>}
      {state === "Suspended" && vendor.stateReason && <p className="rounded-lg bg-red-50 p-3 text-[14px] text-red-800">Suspended: {vendor.stateReason}</p>}

      <div className="grid gap-4 lg:grid-cols-2">
        <section className={cn(portalCard, "p-4 md:p-5")}>
          <CardTitle icon={Crown} title="Plan" subtitle="Change the plan after the vendor has paid our team." />
          <div className="mt-4 grid grid-cols-2 gap-3 text-[14px]">
            <div className="rounded-xl bg-gray-50 p-3">
              <p className="text-[12px] font-bold uppercase tracking-wide text-ink/70">Current</p>
              <p className="text-[18px] font-extrabold text-ink">{plan}</p>
            </div>
            <div className="rounded-xl bg-gray-50 p-3">
              <p className="text-[12px] font-bold uppercase tracking-wide text-ink/70">Renews</p>
              <p className="text-[18px] font-extrabold text-ink">{plan === "Basic" || !vendor.planEnds ? "Not needed" : dateLabel(vendor.planEnds)}</p>
            </div>
          </div>
          {isOwner ? (
          <div className="mt-4 flex gap-2">
            <div className="flex-1">
              <Dropdown value={newPlan} onChange={(v) => { setNewPlan(v); setSaved(false); }} options={["Basic", "Verified", "Featured"]} aria-label="New plan" />
            </div>
            <button
              type="button"
              disabled={busy || newPlan === plan}
              onClick={async () => {
                if (await act("plan", { plan: newPlan.toLowerCase() as Lowercase<PlanName> })) setSaved(true);
              }}
              className={cn(primaryBtn, "h-12 disabled:opacity-50")}
            >
              Save Plan
            </button>
          </div>
          ) : (
            <p className="mt-4 text-[14px] text-ink/80">Only an owner can change plans.</p>
          )}
          {saved && (
            <p role="status" className="mt-2 flex items-center gap-1.5 text-[14px] font-semibold text-primary">
              <Check className="size-4" /> Plan changed to {plan}
            </p>
          )}
        </section>

        <section className={cn(portalCard, "p-4 md:p-5")}>
          <CardTitle icon={BadgeCheck} title="Verification" subtitle={`${vendor.levels.length} of 4 levels checked`} />
          <ul className="mt-4 space-y-2">
            {levels.map((l, i) => {
              const ok = vendor.levels.includes(i + 1);
              return (
                <li key={l} className="flex items-center gap-3 rounded-xl border-2 border-line px-3 py-2.5">
                  <span className={cn("grid size-7 place-items-center rounded-full text-[12px] font-extrabold", ok ? "bg-brand text-forest" : "bg-gray-100 text-ink/70")}>
                    {ok ? <Check className="size-4" strokeWidth={3} /> : i + 1}
                  </span>
                  <span className="flex-1 text-[14px] font-semibold text-ink">{l}</span>
                  <span className={cn("text-[13px] font-bold", ok ? "text-primary" : "text-ink/70")}>{ok ? "Checked" : "Not checked"}</span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      <section className={cn(portalCard, "p-4 md:p-5")}>
        <CardTitle icon={Wrench} title="Services" subtitle={`${vendor.services} services · ${vendor.category}`} />
        {vendor.serviceList.length === 0 ? (
          <p className="mt-3 text-[14px] text-ink/80">No services yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line">
            {vendor.serviceList.map((s) => (
              <li key={s.id} className="flex items-center gap-2 py-2.5 text-[14px]">
                <span className="min-w-0 flex-1 truncate font-semibold text-ink">{s.title}</span>
                <span className="text-[13px] text-ink/80">{serviceState[s.status]}</span>
              </li>
            ))}
          </ul>
        )}
        {vendor.slug && (
          <Link href={`/vendors/${vendor.slug}`} className="mt-3 inline-block text-[14px] font-semibold text-primary hover:underline">
            Open public profile
          </Link>
        )}
      </section>
    </div>
  );
}
