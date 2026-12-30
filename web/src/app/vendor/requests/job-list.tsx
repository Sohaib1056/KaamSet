"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CalendarDays, CalendarRange, ChevronRight, Clock, HandCoins, Inbox, MapPin } from "lucide-react";
import { appList, LoadState, PlanLock, portalCard } from "@/components/portal-ui";
import { StatusBadge } from "@/components/ui";
import { dayLabel, statusLabel, timeLabel, whenLabel, type VendorBooking, type VendorBookings } from "@/lib/bookings";
import { useRealtime } from "@/lib/realtime";
import { useApi } from "@/lib/use-api";
import { cn, formatPKR } from "@/lib/utils";

const tabs = [
  { key: "new", label: "New requests", match: (j: VendorBooking) => j.status === "requested" },
  { key: "upcoming", label: "Upcoming", match: (j: VendorBooking) => j.status === "confirmed" || j.status === "in_progress" },
  { key: "done", label: "Done", match: (j: VendorBooking) => j.status === "completed" },
  { key: "closed", label: "Cancelled", match: (j: VendorBooking) => j.status === "cancelled" },
] as const;
type Tab = (typeof tabs)[number]["key"];

export function JobList() {
  const { data, error, reload } = useApi<VendorBookings>("/vendor/bookings");
  // Reload when the other side changes something (a new notice arrives).
  useRealtime("notification:new", reload);
  if (!data) return <LoadState error={error} onRetry={reload} />;
  return <List bookings={data.bookings} monthly={data.monthly} />;
}

function List({ bookings, monthly }: VendorBookings) {
  const params = useSearchParams();
  const router = useRouter();
  const p = params.get("tab");
  const tab = tabs.find((t) => t.key === p) ?? tabs[0];
  // New requests by visit time, soonest first; everything else newest first.
  const list = bookings.filter(tab.match).sort((a, b) => (tab.key === "new" || tab.key === "upcoming" ? a.visitStart.localeCompare(b.visitStart) : b.visitStart.localeCompare(a.visitStart)));
  const full = monthly.limit !== null && monthly.used >= monthly.limit;

  const earned = bookings.filter((j) => j.status === "completed").reduce((s, j) => s + (j.agreedPrice ?? 0), 0);
  const stats = [
    { icon: Inbox, label: "New requests", value: String(bookings.filter(tabs[0].match).length) },
    { icon: CalendarDays, label: "Upcoming visits", value: String(bookings.filter(tabs[1].match).length) },
    { icon: HandCoins, label: "Agreed on done jobs", value: formatPKR(earned) },
    { icon: CalendarRange, label: monthly.limit === null ? "Requests this month" : "Requests this month (Basic)", value: monthly.limit === null ? String(monthly.used) : `${monthly.used} of ${monthly.limit}` },
  ];

  return (
    <div className="space-y-4">
      {full && (
        <PlanLock
          plan="Verified"
          text={`You have had all ${monthly.limit} booking requests of the Basic plan this month, so customers see you as fully booked. Upgrade to get every request.`}
        />
      )}
      <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {stats.map(({ icon: Icon, label, value }) => (
          <div key={label} className={cn(portalCard, "flex items-center gap-3 p-4 max-lg:border max-lg:border-line max-lg:p-3")}>
            <span className="grid size-11 max-lg:size-9 shrink-0 place-items-center rounded-xl bg-mint text-primary"><Icon className="size-5" /></span>
            <span className="min-w-0">
              <span className="block truncate text-[22px] font-extrabold leading-none text-ink">{value}</span>
              <span className="mt-1 block text-[13px] font-semibold text-ink/80">{label}</span>
            </span>
          </div>
        ))}
      </section>

      <section className={cn(portalCard, appList.section)}>
        <div role="tablist" aria-label="Booking status" className={cn("flex gap-1 overflow-x-auto border-b-2 border-line p-3 max-lg:gap-2", appList.tabs)}>
          {tabs.map((t) => {
            const n = bookings.filter(t.match).length;
            const on = t.key === tab.key;
            return (
              <button
                key={t.key}
                role="tab"
                type="button"
                aria-selected={on}
                onClick={() => router.replace(t.key === "new" ? "/vendor/requests" : `/vendor/requests?tab=${t.key as Tab}`, { scroll: false })}
                className={cn(
                  "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3 text-[14px] font-bold transition",
                  on ? "bg-primary text-white" : "text-ink/80 hover:bg-mint hover:text-primary",
                  appList.tab(on),
                )}
              >
                {t.label}
                <span className={cn("rounded-full px-1.5 text-[12px]", on ? "bg-white/20" : t.key === "new" && n ? "bg-warning-soft text-amber-800" : "bg-gray-100")}>{n}</span>
              </button>
            );
          })}
        </div>

        {list.length ? (
          <ul className={cn("divide-y-2 divide-line", appList.rows)}>
            {list.map((j) => (
              <li key={j.id}>
                <Link href={`/vendor/requests/${j.id}`} className="group flex items-center gap-3 px-4 py-3.5 transition hover:bg-mint/50">
                  <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-[14px] font-bold text-white">
                    {j.customer.name.split(" ").map((w) => w[0]).join("").slice(0, 2)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="text-[16px] font-extrabold text-ink group-hover:text-primary">{j.service.title}</span>
                      <StatusBadge status={statusLabel[j.status]} />
                    </span>
                    <span className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[13px] text-ink/80">
                      <span className="font-semibold text-ink">{j.customer.name}</span>
                      <span className="inline-flex items-center gap-1"><CalendarDays className="size-3.5" /> {dayLabel(j.visitStart)}, {timeLabel(j.visitStart)}</span>
                      <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" /> {j.area}</span>
                      {j.status === "requested" ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-amber-700"><Clock className="size-3.5" /> Received {whenLabel(j.createdAt)}</span>
                      ) : (
                        j.agreedPrice && <span className="font-semibold text-ink">{formatPKR(j.agreedPrice)}</span>
                      )}
                    </span>
                  </span>
                  <span className="hidden text-[14px] font-bold text-primary sm:block">{j.status === "requested" ? "Reply" : "Open"}</span>
                  <ChevronRight className="size-5 shrink-0 text-ink/50 group-hover:text-primary" />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className={cn("flex flex-col items-center gap-2 p-10 text-center", appList.empty)}>
            <span className="grid size-12 place-items-center rounded-2xl bg-mint text-primary"><Inbox className="size-6" /></span>
            <p className="text-[17px] font-extrabold text-ink">Nothing here</p>
            <p className="text-[14px] text-ink/80">New bookings from customers will show up here.</p>
          </div>
        )}
      </section>
    </div>
  );
}
