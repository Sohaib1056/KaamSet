"use client";

import { useState } from "react";
import Link from "next/link";
import { BarChart3, Download, Info, Receipt, Search } from "lucide-react";
import { CardTitle, LoadState, outlineBtn, portalCard } from "@/components/portal-ui";
import { dayLabel as dateLabel } from "@/lib/bookings";
import { useRealtime } from "@/lib/realtime";
import { useApi } from "@/lib/use-api";
import type { CashRecord } from "@/lib/vendor-stats";
import { cn, formatPKR } from "@/lib/utils";

const periods = [
  { id: "today", label: "Today", days: 0 },
  { id: "week", label: "This week", days: 6 },
  { id: "month", label: "This month", days: 29 },
] as const;

type PeriodId = (typeof periods)[number]["id"];

const dayLabel = (ago: number) => (ago === 0 ? "Today" : ago === 1 ? "Yest." : `${ago}d`);

export function EarningsView() {
  const { data, error, reload } = useApi<CashRecord[]>("/vendor/earnings");
  useRealtime("notification:new", reload);
  if (!data) return <LoadState error={error} onRetry={reload} />;
  return <Earnings cashRecords={data} />;
}

function Earnings({ cashRecords }: { cashRecords: CashRecord[] }) {
  const [period, setPeriod] = useState<PeriodId>("month");
  const [q, setQ] = useState("");
  const max = periods.find((p) => p.id === period)!.days;

  const inPeriod = cashRecords.filter((r) => r.daysAgo <= max);
  const total = inPeriod.reduce((s, r) => s + r.amount, 0);
  const material = inPeriod.reduce((s, r) => s + (r.material ?? 0), 0);
  const s = q.trim().toLowerCase();
  const rows = inPeriod.filter((r) => !s || [r.customer, r.service, `j-${r.job}`, String(r.job)].some((x) => x.toLowerCase().includes(s)));

  // Last 14 days, oldest first.
  const days = Array.from({ length: 14 }, (_, i) => {
    const ago = 13 - i;
    return { ago, cash: cashRecords.filter((r) => r.daysAgo === ago).reduce((sum, r) => sum + r.amount, 0) };
  });
  const top = Math.max(...days.map((d) => d.cash), 1);

  const cards = [
    { label: "Cash received", value: formatPKR(total), note: `${inPeriod.length} jobs` },
    { label: "Spent on material", value: formatPKR(material), note: "What you noted" },
    { label: "Kept after material", value: formatPKR(total - material), note: "Cash minus material", strong: true },
    { label: "Average per job", value: inPeriod.length ? formatPKR(Math.round(total / inPeriod.length)) : "—", note: "Cash per finished job" },
  ];

  function download() {
    const lines = [["Date", "Job", "Customer", "Service", "Cash (PKR)", "Material (PKR)"], ...rows.map((r) => [dateLabel(r.at), `J-${r.job}`, r.customer, r.service, r.amount, r.material ?? 0])];
    const csv = lines.map((l) => l.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `kaamset-earnings-${period}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-2 overflow-x-auto [scrollbar-width:none] max-sm:w-full [&::-webkit-scrollbar]:hidden [&>button]:shrink-0" role="tablist">
          {periods.map((p) => (
            <button
              key={p.id}
              role="tab"
              aria-selected={period === p.id}
              onClick={() => setPeriod(p.id)}
              className={cn(
                "h-9 rounded-full border-2 px-3.5 text-[14px] font-bold transition",
                period === p.id ? "border-primary bg-primary text-white" : "border-line bg-white text-ink hover:border-primary/40",
              )}
            >
              {p.label}
            </button>
          ))}
        </div>
        <button type="button" onClick={download} className={cn(outlineBtn, "ml-auto max-sm:w-full")}>
          <Download className="size-4" /> Download CSV
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className={cn(portalCard, "p-3.5", c.strong && "border-primary/50 bg-mint/40")}>
            <p className="text-[13px] font-bold text-ink/75">{c.label}</p>
            <p className={cn("mt-0.5 text-[22px] font-extrabold leading-tight", c.strong ? "text-primary" : "text-ink")}>{c.value}</p>
            <p className="mt-0.5 text-[12px] text-ink/70">{c.note}</p>
          </div>
        ))}
      </div>

      <section className={cn(portalCard, "p-4 md:p-5")}>
        <CardTitle icon={BarChart3} title="Last 14 Days" subtitle="Cash recorded each day" />
        <div className="mt-4 flex h-[170px] items-end gap-1.5 border-b-2 border-line sm:gap-2.5">
          {days.map((d) => (
            <div key={d.ago} className="flex h-full flex-1 flex-col items-center justify-end">
              {d.cash > 0 && <span className="mb-1 hidden text-[11px] font-bold text-ink md:block">{(d.cash / 1000).toFixed(1)}k</span>}
              <div
                className={cn("w-full max-w-[40px] rounded-t-md", d.cash ? "bg-primary" : "bg-gray-100")}
                style={{ height: d.cash ? `${(d.cash / top) * 80}%` : "4px" }}
                title={`${dayLabel(d.ago)}: ${formatPKR(d.cash)}`}
              />
            </div>
          ))}
        </div>
        <div className="mt-1.5 flex gap-1.5 sm:gap-2.5">
          {days.map((d) => (
            <span key={d.ago} className="flex-1 text-center text-[10px] font-semibold text-ink/70 sm:text-[11px]">{d.ago % 2 === 0 ? dayLabel(d.ago) : ""}</span>
          ))}
        </div>
      </section>

      <section className={portalCard}>
        <div className="flex flex-col gap-2 border-b-2 border-line p-3 md:flex-row md:items-center">
          <div className="flex-1"><CardTitle icon={Receipt} title="Cash Records" /></div>
          <div className="relative md:w-[300px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink/60" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search customer, service or job"
              aria-label="Search cash records"
              className="h-10 w-full rounded-lg border-2 border-line pl-9 pr-3 text-[14px] text-ink outline-none placeholder:text-ink/50 focus:border-primary"
            />
          </div>
        </div>
        {/* Phones: one card per record instead of a wide table */}
        <ul className="divide-y divide-line sm:hidden">
          {rows.map((r) => (
            <li key={r.job}>
              <Link href={`/vendor/requests/${r.job}`} className="flex items-center gap-3 px-4 py-3 active:bg-mint/50">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-bold text-ink">{r.customer}</span>
                  <span className="block truncate text-[13px] text-ink/70">
                    {r.service} · {dateLabel(r.at)}
                    {r.disputed && <span className="ml-1.5 rounded-full bg-warning-soft px-1.5 py-0.5 text-[11px] font-bold text-amber-800">Checking</span>}
                  </span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="block text-[15px] font-extrabold text-ink">{formatPKR(r.amount)}</span>
                  {r.material ? <span className="block text-[12px] text-ink/60">Material {formatPKR(r.material)}</span> : null}
                </span>
              </Link>
            </li>
          ))}
          {rows.length > 0 && (
            <li className="flex items-center justify-between bg-mint/50 px-4 py-3">
              <span className="font-extrabold text-ink">Total</span>
              <span className="text-[16px] font-extrabold text-primary">{formatPKR(rows.reduce((t, r) => t + r.amount, 0))}</span>
            </li>
          )}
        </ul>
        <div className="overflow-x-auto max-sm:[&>table]:hidden">
          <table className="w-full min-w-[640px] text-left text-[14px]">
            <thead>
              <tr className="text-[12px] uppercase tracking-wide text-ink/70">
                <th className="px-4 py-2.5 font-bold">Date</th>
                <th className="px-4 py-2.5 font-bold">Job</th>
                <th className="px-4 py-2.5 font-bold">Customer</th>
                <th className="px-4 py-2.5 font-bold">Service</th>
                <th className="px-4 py-2.5 text-right font-bold">Material</th>
                <th className="px-4 py-2.5 text-right font-bold">Cash</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.job} className="whitespace-nowrap border-t border-line hover:bg-mint/40">
                  <td className="px-4 py-2.5 text-ink">{dateLabel(r.at)}</td>
                  <td className="px-4 py-2.5">
                    <Link href={`/vendor/requests/${r.job}`} className="font-semibold text-primary hover:underline">J-{r.job}</Link>
                    {r.disputed && <span className="ml-1.5 rounded-full bg-warning-soft px-1.5 py-0.5 text-[11px] font-bold text-amber-800">Checking</span>}
                  </td>
                  <td className="px-4 py-2.5 font-semibold text-ink">{r.customer}</td>
                  <td className="px-4 py-2.5 text-ink/85">{r.service}</td>
                  <td className="px-4 py-2.5 text-right text-ink/80">{r.material ? formatPKR(r.material) : "—"}</td>
                  <td className="px-4 py-2.5 text-right font-bold text-ink">{formatPKR(r.amount)}</td>
                </tr>
              ))}
            </tbody>
            {rows.length > 0 && (
              <tfoot>
                <tr className="border-t-2 border-ink/20">
                  <td className="px-4 py-2.5 font-extrabold text-ink" colSpan={4}>Total</td>
                  <td className="px-4 py-2.5 text-right font-bold text-ink/80">{formatPKR(rows.reduce((t, r) => t + (r.material ?? 0), 0))}</td>
                  <td className="px-4 py-2.5 text-right font-extrabold text-primary">{formatPKR(rows.reduce((t, r) => t + r.amount, 0))}</td>
                </tr>
              </tfoot>
            )}
          </table>
          {rows.length === 0 && <p className="p-8 text-center text-[14px] text-ink/80">No cash recorded for this time.</p>}
        </div>
      </section>

      <p className="flex items-start gap-2 rounded-xl bg-gray-50 p-3 text-[13px] text-ink/80">
        <Info className="mt-0.5 size-4 shrink-0 text-ink/60" />
        Customers pay you directly in cash. KaamSet does not take a cut of job money. To add cash, open the job in{" "}
        <Link href="/vendor/requests" className="font-bold text-primary hover:underline">Bookings</Link> and mark it done.
      </p>
    </div>
  );
}
