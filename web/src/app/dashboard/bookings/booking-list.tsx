"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { CalendarX, Search } from "lucide-react";
import { appList, LoadState, portalCard, primaryBtn } from "@/components/portal-ui";
import { activeStatuses, type CustomerBooking } from "@/lib/bookings";
import { useRealtime } from "@/lib/realtime";
import { useApi } from "@/lib/use-api";
import { cn } from "@/lib/utils";
import { BookingRow } from "../booking-row";

const tabs = [
  { key: "active", label: "Active" },
  { key: "past", label: "Completed" },
  { key: "cancelled", label: "Cancelled" },
] as const;
type Tab = (typeof tabs)[number]["key"];

const inTab = (bookings: CustomerBooking[], tab: Tab) =>
  bookings.filter((b) =>
    tab === "active" ? activeStatuses.includes(b.status) : tab === "past" ? b.status === "completed" : b.status === "cancelled",
  );

export function BookingList() {
  const { data, error, reload } = useApi<CustomerBooking[]>("/bookings");
  // Reload when the other side changes something (a new notice arrives).
  useRealtime("notification:new", reload);
  if (!data) return <LoadState error={error} onRetry={reload} />;
  return <List bookings={data} />;
}

function List({ bookings }: { bookings: CustomerBooking[] }) {
  const params = useSearchParams();
  const router = useRouter();
  const tabParam = params.get("tab");
  const tab: Tab = tabs.some((t) => t.key === tabParam) ? (tabParam as Tab) : "active";
  const [q, setQ] = useState("");

  const needle = q.trim().toLowerCase();
  const list = inTab(bookings, tab).filter(
    (b) => !needle || [b.service.title, b.ref, String(b.id), b.vendor.name].some((x) => x.toLowerCase().includes(needle)),
  );

  return (
    <section className={cn(portalCard, appList.section)}>
      <div className="flex flex-col-reverse gap-3 border-b-2 border-line p-3 max-lg:border-0 max-lg:p-0 max-lg:pb-3 md:flex-row md:items-center md:justify-between">
        <div role="tablist" aria-label="Booking status" className={cn("flex gap-1 overflow-x-auto max-lg:gap-2", appList.tabs)}>
          {tabs.map((t) => (
            <button
              key={t.key}
              role="tab"
              type="button"
              aria-selected={tab === t.key}
              onClick={() => router.replace(t.key === "active" ? "/dashboard/bookings" : `/dashboard/bookings?tab=${t.key}`, { scroll: false })}
              className={cn(
                "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3 text-[14px] font-bold transition",
                tab === t.key ? "bg-primary text-white" : "text-ink/80 hover:bg-mint hover:text-primary",
                appList.tab(tab === t.key),
              )}
            >
              {t.label}
              <span className={cn("rounded-full px-1.5 text-[12px]", tab === t.key ? "bg-white/20" : "bg-gray-100")}>{inTab(bookings, t.key).length}</span>
            </button>
          ))}
        </div>
        <label className="relative md:w-72">
          <span className="sr-only">Search bookings</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink/60" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search service, professional or #ID"
            className="h-10 w-full rounded-lg border-2 border-line bg-white pl-9 max-lg:h-11 max-lg:rounded-xl max-lg:border pr-3 text-[14px] text-ink outline-none focus:border-primary"
          />
        </label>
      </div>

      {list.length ? (
        <div className={cn("divide-y-2 divide-line", appList.rows)}>
          {list.map((b) => <BookingRow key={b.id} b={b} />)}
        </div>
      ) : (
        <div className={cn("flex flex-col items-center gap-2 p-10 text-center", appList.empty)}>
          <span className="grid size-12 place-items-center rounded-2xl bg-mint text-primary"><CalendarX className="size-6" /></span>
          <p className="text-[17px] font-extrabold text-ink">{needle ? "No bookings match your search" : "Nothing here yet"}</p>
          <p className="text-[14px] text-ink/80">{needle ? "Try another word." : "When you book a visit it will show up here."}</p>
          {!needle && <Link href="/vendors" className={cn(primaryBtn, "mt-2")}>Find a Professional</Link>}
        </div>
      )}
    </section>
  );
}
