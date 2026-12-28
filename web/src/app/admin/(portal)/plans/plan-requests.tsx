"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Phone, Rocket, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import { dateLabel, errorText, type PaidVendor, type PlanRequest, type PlanRequestState, type SiteSettings } from "@/lib/admin-api";
import { LoadState, outlineBtn, portalCard, primaryBtn } from "@/components/portal-ui";
import { planTone } from "../vendors/vendor-table";

const stateTone: Record<PlanRequestState, string> = {
  New: "bg-warning-soft text-amber-800",
  Contacted: "bg-sky-50 text-sky-700",
  Active: "bg-mint text-primary",
  Declined: "bg-gray-100 text-ink/80",
};

const tabs = ["Open", "Done"] as const;

export function PlanRequests() {
  const requests = useApi<PlanRequest[]>("/admin/plan-requests");
  const paid = useApi<PaidVendor[]>("/admin/paid-plans");
  const settings = useApi<SiteSettings>("/admin/settings");
  if (!requests.data || !paid.data || !settings.data) {
    const error = requests.error ?? paid.error ?? settings.error;
    return <LoadState error={error} onRetry={() => [requests, paid, settings].forEach((x) => x.reload())} />;
  }
  const p = settings.data.prices;
  const prices = { Basic: "Free", Verified: `PKR ${p.verified.toLocaleString()}/month`, Featured: `PKR ${p.featured.toLocaleString()}/month`, Boost: `PKR ${p.boost.toLocaleString()}/week` };
  return <Desk list={requests.data} setList={(l) => requests.setData(() => l)} paid={paid.data} onPaidChange={paid.reload} prices={prices} />;
}

function Desk({
  list,
  setList,
  paid,
  onPaidChange,
  prices,
}: {
  list: PlanRequest[];
  setList: (l: PlanRequest[]) => void;
  paid: PaidVendor[];
  onPaidChange: () => void;
  prices: Record<"Basic" | "Verified" | "Featured" | "Boost", string>;
}) {
  const [tab, setTab] = useState<(typeof tabs)[number]>("Open");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const toApi: Record<PlanRequestState, string> = { New: "new", Contacted: "contacted", Active: "done", Declined: "declined" };
  async function set(id: string, state: PlanRequestState) {
    setBusy(true);
    setErr("");
    try {
      setList(await api<PlanRequest[]>(`/admin/plan-requests/${id}`, { method: "POST", body: { state: toApi[state] } }));
      if (state === "Active") onPaidChange();
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  const open = (r: PlanRequest) => r.state === "New" || r.state === "Contacted";
  const shown = list.filter((r) => (tab === "Open" ? open(r) : !open(r)));

  return (
    <div className="space-y-4">
      <section className={portalCard}>
        <div className="flex items-center gap-2 border-b-2 border-line px-4 py-3">
          <h2 className="flex-1 text-[19px] font-extrabold tracking-tight text-ink">Requests</h2>
          {tabs.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={cn("h-8 rounded-full border-2 px-3.5 text-[13px] font-bold transition", tab === t ? "border-primary bg-primary text-white" : "border-line text-ink hover:border-primary/40")}
            >
              {t} ({list.filter((r) => (t === "Open" ? open(r) : !open(r))).length})
            </button>
          ))}
        </div>

        {err && <p role="alert" className="border-b border-line bg-red-50 px-4 py-2.5 text-[14px] font-semibold text-red-700">{err}</p>}
        {shown.length === 0 ? (
          <p className="px-4 py-10 text-center text-[14px] text-ink/80">{tab === "Open" ? "No open requests." : "Nothing finished yet."}</p>
        ) : (
          <ul>
            {shown.map((r) => (
              <li key={r.id} className="flex flex-col gap-3 border-t border-line px-4 py-4 first:border-t-0 xl:flex-row xl:items-center">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/admin/vendors/${r.vendorId}`} className="text-[16px] font-extrabold text-ink hover:text-primary">
                      {r.business}
                    </Link>
                    <span className={cn("rounded-full px-2.5 py-0.5 text-[12px] font-bold", stateTone[r.state])}>{r.state}</span>
                  </div>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[14px] text-ink/85">
                    <span>{r.vendor}</span>
                    <a href={`tel:${r.phone.replace(/\s/g, "")}`} className="inline-flex items-center gap-1 font-semibold text-primary hover:underline">
                      <Phone className="size-3.5" /> {r.phone}
                    </a>
                    <span>{dateLabel(r.date)}</span>
                  </p>
                </div>
                <div className="flex items-center gap-2 text-[14px] xl:w-[300px]">
                  <span className={cn("rounded-full px-2.5 py-0.5 text-[12px] font-bold", planTone[r.current])}>{r.current}</span>
                  <span className="text-ink/60">→</span>
                  {r.wants === "Boost" ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2.5 py-0.5 text-[12px] font-bold text-violet-700">
                      <Rocket className="size-3" /> Boost
                    </span>
                  ) : (
                    <span className={cn("rounded-full px-2.5 py-0.5 text-[12px] font-bold", planTone[r.wants])}>{r.wants}</span>
                  )}
                  <span className="min-w-0 truncate font-semibold text-ink">{prices[r.wants]}</span>
                </div>
                {r.service && <p className="text-[13px] text-ink/80">Service: {r.service}</p>}
                {open(r) && (
                  <div className="flex flex-wrap gap-2">
                    {r.state === "New" && (
                      <button type="button" disabled={busy} onClick={() => set(r.id, "Contacted")} className={cn(outlineBtn, "h-9")}>
                        <Phone className="size-4" /> Mark Called
                      </button>
                    )}
                    <button type="button" disabled={busy} onClick={() => set(r.id, "Declined")} aria-label="Decline" className={cn(outlineBtn, "h-9 px-3 hover:border-red-300 hover:text-red-600")}>
                      <X className="size-4" />
                    </button>
                    <button type="button" disabled={busy} onClick={() => set(r.id, "Active")} className={cn(primaryBtn, "h-9")}>
                      <Check className="size-4" /> Activate
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={portalCard}>
        <div className="border-b-2 border-line px-4 py-3">
          <h2 className="text-[19px] font-extrabold tracking-tight text-ink">Active Paid Plans</h2>
          <p className="text-[13px] text-ink/80">Call the vendor before the renewal date.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-[14px]">
            <thead>
              <tr className="text-[12px] uppercase tracking-wide text-ink/70">
                <th className="px-4 py-2.5 font-bold">Vendor</th>
                <th className="px-4 py-2.5 font-bold">Plan</th>
                <th className="px-4 py-2.5 font-bold">Price</th>
                <th className="px-4 py-2.5 font-bold">Renews</th>
              </tr>
            </thead>
            <tbody>
              {paid.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-ink/70">No paid plans yet.</td>
                </tr>
              )}
              {paid.map((v) => (
                <tr key={v.id} className="border-t border-line">
                  <td className="px-4 py-3">
                    <Link href={`/admin/vendors/${v.id}`} className="font-bold text-ink hover:text-primary">
                      {v.business}
                    </Link>
                    <p className="text-[13px] text-ink/80">{v.phone}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className={cn("rounded-full px-2.5 py-0.5 text-[12px] font-bold", planTone[v.plan])}>{v.plan}</span>
                  </td>
                  <td className="px-4 py-3 font-semibold text-ink">{prices[v.plan]}</td>
                  <td className="px-4 py-3 text-ink/85">{v.planEnds ? dateLabel(v.planEnds) : "Not set"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
