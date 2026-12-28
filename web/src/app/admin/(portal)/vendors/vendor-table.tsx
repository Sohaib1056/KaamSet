"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, Search } from "lucide-react";
import { Dropdown } from "@/components/dropdown";
import { cn } from "@/lib/utils";
import { useApi } from "@/lib/use-api";
import { dateLabel, type AdminVendor } from "@/lib/admin-api";
import { LoadState, portalCard } from "@/components/portal-ui";

export const planTone = { Basic: "bg-gray-100 text-ink/80", Verified: "bg-mint text-primary", Featured: "bg-brand/20 text-forest" };

export function VendorTable() {
  const { data, error, reload } = useApi<AdminVendor[]>("/admin/vendors");
  if (!data) return <LoadState error={error} onRetry={reload} />;
  return <Table vendors={data} />;
}

function Table({ vendors }: { vendors: AdminVendor[] }) {
  const [q, setQ] = useState("");
  const [plan, setPlan] = useState("all");
  const [state, setState] = useState("all");

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return vendors.filter(
      (v) =>
        (plan === "all" || v.plan === plan) &&
        (state === "all" || v.state === state) &&
        (!s || [v.name, v.business, v.phone, v.category, v.area].some((x) => x.toLowerCase().includes(s))),
    );
  }, [vendors, q, plan, state]);

  return (
    <section className={portalCard}>
      <div className="flex flex-col gap-2 border-b-2 border-line p-3 md:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink/60" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, business, phone or area"
            aria-label="Search vendors"
            className="h-11 w-full rounded-lg border-2 border-line pl-9 pr-3 text-[14px] text-ink outline-none placeholder:text-ink/50 focus:border-primary"
          />
        </div>
        <div className="grid grid-cols-2 gap-2 md:w-[360px]">
          <Dropdown value={plan} onChange={setPlan} options={[{ value: "all", label: "All plans" }, "Basic", "Verified", "Featured"]} aria-label="Plan" />
          <Dropdown value={state} onChange={setState} options={[{ value: "all", label: "All statuses" }, "Active", "Suspended"]} aria-label="Status" />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] text-left text-[14px]">
          <thead>
            <tr className="text-[12px] uppercase tracking-wide text-ink/70">
              <th className="px-4 py-2.5 font-bold">Vendor</th>
              <th className="px-4 py-2.5 font-bold">Service</th>
              <th className="px-4 py-2.5 font-bold">Plan</th>
              <th className="px-4 py-2.5 font-bold">Checks</th>
              <th className="px-4 py-2.5 font-bold">Joined</th>
              <th className="px-4 py-2.5 font-bold">Status</th>
              <th className="px-4 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {rows.map((v) => (
              <tr key={v.id} className="whitespace-nowrap border-t border-line transition hover:bg-mint/40">
                <td className="px-4 py-3">
                  <Link href={`/admin/vendors/${v.id}`} className="font-bold text-ink hover:text-primary">
                    {v.business}
                  </Link>
                  <p className="text-[13px] text-ink/80">
                    {v.name} · {v.phone}
                  </p>
                </td>
                <td className="px-4 py-3 text-ink">
                  {v.category}
                  <p className="text-[13px] text-ink/80">{v.area}</p>
                </td>
                <td className="px-4 py-3">
                  <span className={cn("rounded-full px-2.5 py-0.5 text-[12px] font-bold", planTone[v.plan])}>{v.plan}</span>
                </td>
                <td className="px-4 py-3">
                  <span className="flex gap-1" aria-label={`${v.level} of 4 levels checked`}>
                    {[1, 2, 3, 4].map((n) => (
                      <span key={n} className={cn("h-2 w-4 rounded-full", v.levels.includes(n) ? "bg-brand" : "bg-gray-200")} />
                    ))}
                  </span>
                </td>
                <td className="px-4 py-3 text-ink/80">{dateLabel(v.joined)}</td>
                <td className="px-4 py-3">
                  <span className={cn("rounded-full px-2.5 py-0.5 text-[12px] font-bold", v.state === "Active" ? "bg-mint text-primary" : "bg-red-50 text-red-700")}>{v.state}</span>
                </td>
                <td className="px-4 py-3 text-right">
                  <Link href={`/admin/vendors/${v.id}`} aria-label={`Open ${v.business}`} className="inline-grid size-8 place-items-center rounded-lg text-ink/70 hover:bg-mint hover:text-primary">
                    <ChevronRight className="size-4" />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p className="px-4 py-10 text-center text-[14px] text-ink/80">No vendors match your search.</p>}
      </div>
      <p className="border-t-2 border-line px-4 py-2.5 text-[13px] text-ink/80">
        Showing {rows.length} of {vendors.length} vendors
      </p>
    </section>
  );
}
