"use client";

import Link from "next/link";
import { ArrowRight, BadgeCheck, ChevronRight, Crown, Flag, Store, Users, Wallet, Wrench } from "lucide-react";
import { cn } from "@/lib/utils";
import { useApi } from "@/lib/use-api";
import { dayLabel } from "@/lib/bookings";
import type { AdminArea, AdminDashboard, QueueRow } from "@/lib/admin-api";
import { LoadState, PageHeader, portalCard } from "@/components/portal-ui";
import { useAdminMe } from "./admin-shell";

/** A queue whose side column is the date it came in. */
const dated = (q: { count: number; rows: QueueRow[] }) => ({ count: q.count, rows: q.rows.map((r) => ({ ...r, side: dayLabel(r.side) })) });

const statIcons = [Users, Store, Wallet, BadgeCheck];

export function DashboardView() {
  const me = useAdminMe();
  const { data: d, error, reload } = useApi<AdminDashboard>("/admin/dashboard");
  if (!d) return <LoadState error={error} onRetry={reload} />;
  const can = (a: AdminArea) => me.areas.includes(a);
  const byPlan = d.byPlan;
  const total = Math.max(1, byPlan.reduce((n, p) => n + p.count, 0));
  const stats = [
    { label: "Customers", value: d.customers.total.toLocaleString(), note: `+${d.customers.thisWeek} this week` },
    { label: "Vendors", value: d.vendors.total.toLocaleString(), note: `+${d.vendors.thisWeek} this week` },
    { label: "Paid plans", value: d.paidPlans.total.toLocaleString(), note: `About PKR ${d.paidPlans.monthly.toLocaleString()} a month` },
    { label: "Waiting checks", value: String(d.verification.count + d.services.count), note: `${d.verification.count} verification, ${d.services.count} services` },
  ];

  return (
    <div className="mx-auto max-w-[1180px] space-y-4">
      <PageHeader title="Dashboard" subtitle="What is happening on KaamSet today, and what needs your attention." />

      <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {stats.map((s, i) => {
          const Icon = statIcons[i]!;
          return (
            <div key={s.label} className={cn(portalCard, "p-4")}>
              <div className="flex items-center justify-between">
                <span className="text-[14px] font-bold text-ink">{s.label}</span>
                <span className="grid size-8 place-items-center rounded-lg bg-mint text-primary">
                  <Icon className="size-4" />
                </span>
              </div>
              <p className="mt-2 text-[26px] font-extrabold leading-none text-ink">{s.value}</p>
              <p className="mt-1.5 text-[13px] text-ink/80">{s.note}</p>
            </div>
          );
        })}
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        {can("verification") && <Queue icon={BadgeCheck} title="Verification checks" href="/admin/verification" {...dated(d.verification)} />}
        {can("services") && <Queue icon={Wrench} title="New services" href="/admin/services" {...dated(d.services)} />}
        {can("plans") && <Queue icon={Crown} title="Plan and boost requests" href="/admin/plans" {...d.planRequests} />}
        {can("complaints") && <Queue icon={Flag} title="Complaints" href="/admin/complaints" {...d.complaints} />}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
        <section className={portalCard}>
          <div className="flex items-center justify-between border-b-2 border-line px-4 py-3">
            <h2 className="text-[19px] font-extrabold tracking-tight text-ink">Newest Vendors</h2>
            <Link href="/admin/vendors" className="inline-flex items-center gap-0.5 text-[14px] font-semibold text-primary hover:underline">
              All vendors <ChevronRight className="size-4" />
            </Link>
          </div>
          <ul>
            {d.newestVendors.length === 0 && <li className="px-4 py-6 text-center text-[14px] text-ink/70">No vendors yet.</li>}
            {d.newestVendors.map((v) => (
              <li key={v.id} className="border-t border-line first:border-t-0">
                <Link href={can("vendors") ? `/admin/vendors/${v.id}` : "/admin"} className="flex items-center gap-3 px-4 py-3 transition hover:bg-mint/50">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-mint text-[13px] font-extrabold text-primary">{v.name.charAt(0)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-bold text-ink">{v.business}</span>
                    <span className="block text-[13px] text-ink/80">
                      {v.category} · {v.area}
                    </span>
                  </span>
                  <span className="text-[13px] text-ink/80">{dayLabel(v.joined)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className={cn(portalCard, "p-4")}>
          <h2 className="text-[19px] font-extrabold tracking-tight text-ink">Vendors by Plan</h2>
          <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-gray-100">
            {byPlan.map((p, i) => (
              <span key={p.plan} className={["bg-gray-400", "bg-primary", "bg-brand"][i]} style={{ width: `${(p.count / total) * 100}%` }} />
            ))}
          </div>
          <ul className="mt-4 space-y-2.5">
            {byPlan.map((p, i) => (
              <li key={p.plan} className="flex items-center gap-2.5 text-[14px]">
                <span className={cn("size-3 rounded-full", ["bg-gray-400", "bg-primary", "bg-brand"][i])} />
                <span className="flex-1 font-semibold text-ink">{p.plan}</span>
                <span className="font-extrabold text-ink">{p.count}</span>
                <span className="w-10 text-right text-ink/70">{Math.round((p.count / total) * 100)}%</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 rounded-lg bg-mint p-3 text-[13px] text-ink">Plan payments are collected by our team, outside the app. Activate plans in Plans and boosts.</p>
        </section>
      </div>
    </div>
  );
}

function Queue({
  icon: Icon,
  title,
  count,
  href,
  rows,
}: {
  icon: typeof Crown;
  title: string;
  count: number;
  href: string;
  rows: { key: string; main: string; sub: string; side: string }[];
}) {
  return (
    <section className={cn(portalCard, "flex flex-col")}>
      <div className="flex items-center gap-3 border-b-2 border-line px-4 py-3">
        <span className="grid size-9 place-items-center rounded-lg bg-mint text-primary">
          <Icon className="size-[18px]" />
        </span>
        <h2 className="flex-1 text-[17px] font-extrabold tracking-tight text-ink">{title}</h2>
        <span className={cn("rounded-full px-2.5 py-0.5 text-[13px] font-extrabold", count ? "bg-warning-soft text-amber-800" : "bg-mint text-primary")}>{count}</span>
      </div>
      <ul className="flex-1">
        {rows.length === 0 && <li className="px-4 py-5 text-center text-[14px] text-ink/70">Nothing waiting.</li>}
        {rows.map((r) => (
          <li key={r.key} className="flex items-center gap-2 border-t border-line px-4 py-2.5 first:border-t-0">
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[14px] font-bold text-ink">{r.main}</span>
              <span className="block truncate text-[13px] text-ink/80">{r.sub}</span>
            </span>
            <span className="shrink-0 text-[12px] font-semibold text-ink/70">{r.side}</span>
          </li>
        ))}
      </ul>
      <Link href={href} className="flex items-center justify-center gap-1.5 border-t-2 border-line py-2.5 text-[14px] font-bold text-primary transition hover:bg-mint/60">
        Review now <ArrowRight className="size-4" />
      </Link>
    </section>
  );
}
