"use client";

import { useState } from "react";
import { BarChart3, Crown, Download, MapPin, Tags, TrendingDown, TrendingUp } from "lucide-react";
import { Dropdown } from "@/components/dropdown";
import { CardTitle, LoadState, outlineBtn, portalCard } from "@/components/portal-ui";
import { useApi } from "@/lib/use-api";
import { downloadCsv, type Report, type ReportPeriod } from "@/lib/admin-api";
import { cn, formatPKR } from "@/lib/utils";

const periods: { value: ReportPeriod; label: string }[] = [
  { value: "this_month", label: "This month" },
  { value: "last_month", label: "Last month" },
  { value: "last_3_months", label: "Last 3 months" },
];

/** a / b as a whole percent; 0 when there is nothing to divide by. */
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

function change(now: number, before?: number) {
  if (before === undefined || before === 0) return null;
  return Math.round(((now - before) / before) * 100);
}

export function ReportView() {
  const [period, setPeriod] = useState<ReportPeriod>("this_month");
  const { data, error, reload } = useApi<Report>(`/admin/reports?period=${period}`);
  return (
    <div className="space-y-4">
      <div className="w-[200px]">
        <Dropdown value={period} onChange={(v) => setPeriod(v as ReportPeriod)} options={periods} aria-label="Period" />
      </div>
      {data && data.period === period ? <View report={data} /> : <LoadState error={error} onRetry={reload} />}
    </div>
  );
}

function View({ report }: { report: Report }) {
  const r = report.current;
  const prev = report.previous ?? undefined;
  const label = periods.find((p) => p.value === report.period)!.label;

  const cancelRate = pct(r.cancelled, r.bookings);
  const income = r.planIncome + r.boostIncome;

  const cards = [
    { label: "Bookings", value: r.bookings.toLocaleString("en-US"), diff: change(r.bookings, prev?.bookings) },
    { label: "Jobs done", value: r.completed.toLocaleString("en-US"), note: `${pct(r.completed, r.bookings)}% of bookings`, diff: change(r.completed, prev?.completed) },
    { label: "Cancelled", value: `${cancelRate}%`, note: `${r.cancelled} bookings`, diff: prev && prev.bookings ? cancelRate - pct(prev.cancelled, prev.bookings) : null, lowerIsBetter: true, points: true },
    { label: "Cash paid to vendors", value: formatPKR(r.cashRecorded), note: "As recorded by vendors", diff: change(r.cashRecorded, prev?.cashRecorded) },
    { label: "KaamSet income", value: formatPKR(income), note: "Plans and boosts, paid by hand", diff: change(income, prev ? prev.planIncome + prev.boostIncome : undefined) },
    { label: "New vendors", value: String(r.newVendors), diff: change(r.newVendors, prev?.newVendors) },
    { label: "New customers", value: String(r.newCustomers), diff: change(r.newCustomers, prev?.newCustomers) },
    { label: "Avg. job value", value: r.completed ? formatPKR(Math.round(r.cashRecorded / r.completed)) : "—", note: "Cash per finished job" },
  ];

  function download() {
    const lines = [
      ["KaamSet report", label],
      [],
      ["Bookings", r.bookings],
      ["Jobs done", r.completed],
      ["Cancelled", r.cancelled],
      ["Cash paid to vendors (PKR)", r.cashRecorded],
      ["Plan income (PKR)", r.planIncome],
      ["Boost income (PKR)", r.boostIncome],
      ["New vendors", r.newVendors],
      ["New customers", r.newCustomers],
      [],
      ["Category", "Bookings", "Cash (PKR)"],
      ...r.categories.map((c) => [c.name, c.bookings, c.cash]),
      [],
      ["Area", "Bookings"],
      ...r.areas.map((a) => [a.name, a.bookings]),
    ];
    downloadCsv(`kaamset-report-${report.period.replace(/_/g, "-")}.csv`, lines);
  }

  const maxWeek = Math.max(1, ...r.weeks.map((w) => w.bookings));
  const maxCat = Math.max(1, ...r.categories.map((c) => c.bookings));
  const maxArea = Math.max(1, ...r.areas.map((a) => a.bookings));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {prev && <span className="text-[13px] text-ink/75">Compared with last month</span>}
        <button type="button" onClick={download} className={cn(outlineBtn, "ml-auto")}>
          <Download className="size-4" /> Download CSV
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((c) => {
          const good = c.diff == null ? null : c.lowerIsBetter ? c.diff <= 0 : c.diff >= 0;
          return (
            <div key={c.label} className={cn(portalCard, "p-3.5")}>
              <p className="text-[13px] font-bold text-ink/75">{c.label}</p>
              <p className="mt-0.5 text-[22px] font-extrabold leading-tight text-ink">{c.value}</p>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 text-[12px]">
                {c.diff != null && (
                  <span className={cn("inline-flex items-center gap-0.5 font-bold", good ? "text-primary" : "text-red-700")}>
                    {c.diff >= 0 ? <TrendingUp className="size-3.5" /> : <TrendingDown className="size-3.5" />}
                    {c.diff > 0 ? "+" : ""}
                    {c.diff}
                    {c.points ? " pts" : "%"}
                  </span>
                )}
                {c.note && <span className="text-ink/70">{c.note}</span>}
              </div>
            </div>
          );
        })}
      </div>

      {/* Bookings over time */}
      <section className={cn(portalCard, "p-4 md:p-5")}>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <CardTitle icon={BarChart3} title="Bookings Over Time" />
          <div className="flex gap-3 text-[13px] text-ink">
            <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded-sm bg-primary/25" /> Bookings</span>
            <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded-sm bg-primary" /> Jobs done</span>
          </div>
        </div>
        <div className="mt-4 flex h-[200px] items-end gap-3 border-b-2 border-line md:gap-6">
          {r.weeks.map((w) => (
            <div key={w.label} className="flex h-full flex-1 flex-col items-center justify-end">
              <span className="mb-1 text-[13px] font-bold text-ink">{w.bookings}</span>
              <div className="relative w-full max-w-[72px] rounded-t-lg bg-primary/25" style={{ height: `${(w.bookings / maxWeek) * 82}%` }}>
                <div
                  className="absolute inset-x-0 bottom-0 rounded-t-lg bg-primary"
                  style={{ height: `${pct(w.completed, w.bookings)}%` }}
                  title={`${w.completed} done`}
                />
              </div>
            </div>
          ))}
        </div>
        <div className="mt-1.5 flex gap-3 md:gap-6">
          {r.weeks.map((w) => (
            <span key={w.label} className="flex-1 text-center text-[12px] font-semibold text-ink/80">{w.label}</span>
          ))}
        </div>
      </section>

      <div className="grid gap-4 xl:grid-cols-2">
        {/* Categories */}
        <section className={cn(portalCard, "p-4 md:p-5")}>
          <CardTitle icon={Tags} title="Top Categories" />
          {r.categories.length === 0 && <p className="mt-3 text-[14px] text-ink/70">No bookings in this period.</p>}
          <ul className="mt-3 space-y-2.5">
            {r.categories.map((c) => (
              <li key={c.name}>
                <div className="flex items-baseline justify-between gap-2 text-[14px]">
                  <span className="font-bold text-ink">{c.name}</span>
                  <span className="text-ink/80"><span className="font-bold text-ink">{c.bookings}</span> bookings · {formatPKR(c.cash)}</span>
                </div>
                <span className="mt-1 block h-2.5 overflow-hidden rounded-full bg-gray-100">
                  <span className="block h-full rounded-full bg-primary" style={{ width: `${(c.bookings / maxCat) * 100}%` }} />
                </span>
              </li>
            ))}
          </ul>
        </section>

        {/* Areas */}
        <section className={cn(portalCard, "p-4 md:p-5")}>
          <CardTitle icon={MapPin} title="Busiest Areas" />
          {r.areas.length === 0 && <p className="mt-3 text-[14px] text-ink/70">No bookings in this period.</p>}
          <ul className="mt-3 space-y-2.5">
            {r.areas.map((a) => (
              <li key={a.name}>
                <div className="flex items-baseline justify-between gap-2 text-[14px]">
                  <span className="font-bold text-ink">{a.name}</span>
                  <span className="font-bold text-ink">{a.bookings}</span>
                </div>
                <span className="mt-1 block h-2.5 overflow-hidden rounded-full bg-gray-100">
                  <span className="block h-full rounded-full bg-forest" style={{ width: `${(a.bookings / maxArea) * 100}%` }} />
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Income */}
      <section className={cn(portalCard, "p-4 md:p-5")}>
        <CardTitle icon={Crown} title="KaamSet Income" subtitle="Plan and boost fees vendors paid by hand. Cash for jobs goes straight to vendors." />
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[480px] text-left text-[14px]">
            <thead>
              <tr className="text-[12px] uppercase tracking-wide text-ink/70">
                <th className="px-3 py-2 font-bold">Plan</th>
                <th className="px-3 py-2 font-bold">Vendors now</th>
                <th className="px-3 py-2 text-right font-bold">Income</th>
              </tr>
            </thead>
            <tbody>
              {r.plans.map((p) => (
                <tr key={p.name} className="border-t border-line">
                  <td className="px-3 py-2.5 font-bold text-ink">{p.name}</td>
                  <td className="px-3 py-2.5 text-ink">{p.name === "Boost" ? "—" : p.vendors}</td>
                  <td className="px-3 py-2.5 text-right font-semibold text-ink">{formatPKR(p.income)}</td>
                </tr>
              ))}
              <tr className="border-t-2 border-ink/20">
                <td className="px-3 py-2.5 font-extrabold text-ink" colSpan={2}>Total</td>
                <td className="px-3 py-2.5 text-right font-extrabold text-primary">{formatPKR(income)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
