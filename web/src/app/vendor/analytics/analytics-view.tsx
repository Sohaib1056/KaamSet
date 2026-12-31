"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowDown, Clock, Eye, Lightbulb, MapPin, Search, TrendingUp, Wrench } from "lucide-react";
import { CardTitle, LoadState, portalCard } from "@/components/portal-ui";
import { useApi } from "@/lib/use-api";
import type { VendorAnalytics } from "@/lib/vendor-stats";
import { cn, plural } from "@/lib/utils";

const periods = [
  { days: 7, label: "Last 7 Days" },
  { days: 30, label: "Last 30 Days" },
] as const;
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

export function AnalyticsView() {
  const [period, setPeriod] = useState<7 | 30>(7);
  const { data, error, reload } = useApi<VendorAnalytics>(`/vendor/analytics?days=${period}`);

  return (
    <div className="space-y-4">
      <div className="flex gap-2 overflow-x-auto [scrollbar-width:none] sm:flex-wrap [&::-webkit-scrollbar]:hidden [&>button]:shrink-0" role="tablist">
        {periods.map((p) => (
          <button
            key={p.days}
            role="tab"
            aria-selected={period === p.days}
            onClick={() => setPeriod(p.days)}
            className={cn("h-9 rounded-full border-2 px-3.5 text-[14px] font-bold transition", period === p.days ? "border-primary bg-primary text-white" : "border-line bg-white text-ink hover:border-primary/40")}
          >
            {p.label}
          </button>
        ))}
      </div>
      {data && data.days === period ? <Numbers a={data} /> : <LoadState error={error} onRetry={reload} />}
    </div>
  );
}

function Numbers({ a }: { a: VendorAnalytics }) {
  const growth = pct(a.views - a.viewsBefore, a.viewsBefore);

  const funnel = [
    { label: "Saw your profile", value: a.views },
    { label: "Contacted you", value: a.contacts },
    { label: "Sent a booking request", value: a.requests },
    { label: "You accepted", value: a.accepted },
    { label: "Job done", value: a.done },
  ];

  const topDay = Math.max(...a.daily.map((d) => d.views), 1);
  const topArea = Math.max(...a.areas.map((x) => x.requests), 1);
  const weakest = [...a.services].sort((x, y) => pct(x.requests, x.views) - pct(y.requests, y.views))[0];

  const tips = [
    a.replyMins !== null && a.replyMins > 30 && { text: `You reply in about ${a.replyMins} minutes. Customers often book whoever replies first. Try to reply within 15 minutes.`, href: "/vendor/requests", cta: "Open bookings" },
    weakest && weakest.views >= 5 && pct(weakest.requests, weakest.views) < 10 && { text: `“${weakest.title}” gets views but few requests. Add clear photos of past work and a better description.`, href: "/vendor/services", cta: "Edit services" },
    { text: "Profiles with 6 or more work photos get more requests.", href: "/vendor/portfolio", cta: "Add photos" },
  ].filter(Boolean) as { text: string; href: string; cta: string }[];

  return (
    <div className="space-y-4">

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className={cn(portalCard, "p-3.5")}>
          <p className="flex items-center gap-1.5 text-[13px] font-bold text-ink/75"><Eye className="size-4" /> Profile views</p>
          <p className="mt-0.5 text-[24px] font-extrabold text-ink">{a.views}</p>
          <p className={cn("inline-flex items-center gap-1 text-[12px] font-bold", growth >= 0 ? "text-primary" : "text-red-700")}>
            <TrendingUp className="size-3.5" /> {growth >= 0 ? "+" : ""}{growth}% <span className="font-normal text-ink/70">vs the time before</span>
          </p>
        </div>
        <div className={cn(portalCard, "p-3.5")}>
          <p className="text-[13px] font-bold text-ink/75">Booking requests</p>
          <p className="mt-0.5 text-[24px] font-extrabold text-ink">{a.requests}</p>
          <p className="text-[12px] text-ink/70">{pct(a.requests, a.views)}% of people who viewed</p>
        </div>
        <div className={cn(portalCard, "p-3.5")}>
          <p className="text-[13px] font-bold text-ink/75">Accepted</p>
          <p className="mt-0.5 text-[24px] font-extrabold text-ink">{pct(a.accepted, a.requests)}%</p>
          <p className="text-[12px] text-ink/70">{a.accepted} of {plural(a.requests, "request")}</p>
        </div>
        <div className={cn(portalCard, "p-3.5")}>
          <p className="flex items-center gap-1.5 text-[13px] font-bold text-ink/75"><Clock className="size-4" /> Reply time</p>
          <p className={cn("mt-0.5 text-[24px] font-extrabold", a.replyMins !== null && a.replyMins > 30 ? "text-amber-700" : "text-ink")}>{a.replyMins === null ? "—" : `${a.replyMins} min`}</p>
          <p className="text-[12px] text-ink/70">Average first reply</p>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_380px]">
        <section className={cn(portalCard, "min-w-0 p-4 md:p-5")}>
          <CardTitle icon={Eye} title="Profile Views" />
          <div className="mt-4 flex h-[170px] items-end gap-2 border-b-2 border-line sm:gap-4">
            {a.daily.map((d) => (
              <div key={d.label} className="flex h-full flex-1 flex-col items-center justify-end">
                <span className="mb-1 text-[12px] font-bold text-ink">{d.views}</span>
                <div className="w-full max-w-[56px] rounded-t-md bg-primary" style={{ height: `${(d.views / topDay) * 80}%` }} />
              </div>
            ))}
          </div>
          <div className="mt-1.5 flex gap-2 sm:gap-4">
            {a.daily.map((d) => (
              <span key={d.label} className="flex-1 text-center text-[12px] font-semibold text-ink/75">{d.label}</span>
            ))}
          </div>
        </section>

        {/* Funnel */}
        <section className={cn(portalCard, "p-4 md:p-5")}>
          <CardTitle icon={ArrowDown} title="From View to Job" />
          <ol className="mt-3 space-y-1.5">
            {funnel.map((f, i) => (
              <li key={f.label}>
                <div className="flex items-center justify-between gap-2 rounded-lg bg-mint/50 px-3 py-2" style={{ marginRight: `${i * 6}%` }}>
                  <span className="text-[14px] font-semibold text-ink">{f.label}</span>
                  <span className="text-[16px] font-extrabold text-ink">{f.value}</span>
                </div>
                {i < funnel.length - 1 && (
                  <p className="pl-3 text-[12px] font-semibold text-ink/65">↓ {pct(funnel[i + 1]!.value, f.value)}%</p>
                )}
              </li>
            ))}
          </ol>
        </section>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <section className={cn(portalCard, "min-w-0 p-4 md:p-5 xl:col-span-2")}>
          <CardTitle icon={Wrench} title="Your Services" />
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-[14px]">
              <thead>
                <tr className="text-[12px] uppercase tracking-wide text-ink/70">
                  <th className="px-3 py-2 font-bold">Service</th>
                  <th className="px-3 py-2 text-right font-bold">Views</th>
                  <th className="px-3 py-2 text-right font-bold">Requests</th>
                  <th className="px-3 py-2 text-right font-bold">Done</th>
                  <th className="px-3 py-2 text-right font-bold">Booked</th>
                </tr>
              </thead>
              <tbody>
                {a.services.map((s) => (
                  <tr key={s.title} className="border-t border-line">
                    <td className="px-3 py-2.5 font-bold text-ink">{s.title}</td>
                    <td className="px-3 py-2.5 text-right text-ink">{s.views}</td>
                    <td className="px-3 py-2.5 text-right text-ink">{s.requests}</td>
                    <td className="px-3 py-2.5 text-right text-ink">{s.done}</td>
                    <td className="px-3 py-2.5 text-right">
                      <span className={cn("rounded-full px-2 py-0.5 text-[12px] font-bold", pct(s.requests, s.views) >= 10 ? "bg-mint text-primary" : "bg-warning-soft text-amber-800")}>
                        {pct(s.requests, s.views)}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-[12px] text-ink/70">“Booked” is requests out of views. Under 10% means customers look but do not book.</p>
        </section>

        <div className="space-y-4">
          <section className={cn(portalCard, "p-4 md:p-5")}>
            <CardTitle icon={Search} title="How They Found You" />
            {a.sources.length === 0 && <p className="mt-3 text-[14px] text-ink/75">No profile views in this time yet.</p>}
            <ul className="mt-3 space-y-2">
              {a.sources.map((s) => (
                <li key={s.label}>
                  <div className="flex justify-between text-[14px]">
                    <span className="font-semibold text-ink">{s.label}</span>
                    <span className="font-bold text-ink">{s.share}%</span>
                  </div>
                  <span className="mt-1 block h-2 overflow-hidden rounded-full bg-gray-100">
                    <span className="block h-full rounded-full bg-primary" style={{ width: `${s.share}%` }} />
                  </span>
                </li>
              ))}
            </ul>
          </section>
          <section className={cn(portalCard, "p-4 md:p-5")}>
            <CardTitle icon={MapPin} title="Requests by Area" />
            {a.areas.length === 0 && <p className="mt-3 text-[14px] text-ink/75">No booking requests in this time yet.</p>}
            <ul className="mt-3 space-y-2">
              {a.areas.map((x) => (
                <li key={x.name}>
                  <div className="flex justify-between text-[14px]">
                    <span className="font-semibold text-ink">{x.name}</span>
                    <span className="font-bold text-ink">{x.requests}</span>
                  </div>
                  <span className="mt-1 block h-2 overflow-hidden rounded-full bg-gray-100">
                    <span className="block h-full rounded-full bg-forest" style={{ width: `${(x.requests / topArea) * 100}%` }} />
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      <section className={cn(portalCard, "border-brand/40 p-4 md:p-5")}>
        <CardTitle icon={Lightbulb} title="Ways to Get More Bookings" />
        <ul className="mt-3 space-y-2">
          {tips.map((t) => (
            <li key={t.text} className="flex flex-col gap-2 rounded-xl bg-mint/40 p-3 sm:flex-row sm:items-center">
              <span className="flex-1 text-[14px] text-ink">{t.text}</span>
              <Link href={t.href} className="shrink-0 text-[14px] font-bold text-primary hover:underline">{t.cta} →</Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
