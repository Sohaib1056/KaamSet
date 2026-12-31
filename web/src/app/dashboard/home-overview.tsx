"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarCheck, CircleCheck, Heart, MessageCircle, Star } from "lucide-react";
import { LoadState, portalCard } from "@/components/portal-ui";
import { activeStatuses, dayLabel, timeLabel, type CustomerBooking } from "@/lib/bookings";
import { useRealtime } from "@/lib/realtime";
import { useApi } from "@/lib/use-api";
import { cn, unsplash } from "@/lib/utils";
import { BookingRow } from "./booking-row";
import { SavedCount } from "./saved/saved-count";

/** The customer's next visit, counts and active bookings. `children` is the side panel. */
export function HomeOverview({ children }: { children: ReactNode }) {
  const { data: bookings, error, reload } = useApi<CustomerBooking[]>("/bookings");
  // Reload when the other side changes something (a new notice arrives).
  useRealtime("notification:new", reload);
  if (!bookings) return <LoadState error={error} onRetry={reload} />;

  const active = bookings.filter((b) => activeStatuses.includes(b.status)).sort((a, b) => a.visitStart.localeCompare(b.visitStart));
  const done = bookings.filter((b) => b.status === "completed");
  const toReview = done.filter((b) => !b.review);
  const next = active.find((b) => b.status !== "requested") ?? active[0];

  const stats = [
    { icon: CalendarCheck, label: "Active bookings", value: String(active.length), href: "/dashboard/bookings" },
    { icon: CircleCheck, label: "Jobs done", value: String(done.length), href: "/dashboard/bookings?tab=past" },
    { icon: Star, label: "Waiting for review", value: String(toReview.length), href: toReview[0] ? `/dashboard/bookings/${toReview[0].id}` : "/dashboard/bookings" },
    { icon: Heart, label: "Saved professionals", value: <SavedCount />, href: "/dashboard/saved" },
  ];

  return (
    <>
      {/* Next visit */}
      {next && (
        <section className="flex flex-col gap-4 rounded-2xl bg-forest p-4 text-white md:flex-row md:items-center md:p-5">
          <span className="relative size-16 shrink-0 overflow-hidden rounded-2xl bg-white/10">
            {next.vendor.photo && <Image src={unsplash(next.vendor.photo, 160)} alt={next.vendor.name} fill sizes="64px" className="object-cover" />}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#86efac]">
              {next.status === "requested" ? "Waiting for the professional" : "Your next visit"}
            </p>
            <h3 className="text-[20px] font-extrabold tracking-tight">{next.service.title}</h3>
            <p className="text-[14px] text-white/90">
              {next.vendor.name} · {dayLabel(next.visitStart)}, {timeLabel(next.visitStart)} · {next.area}
            </p>
          </div>
          <div className="flex gap-2 max-md:[&>a]:flex-1 max-md:[&>a]:justify-center">
            <Link href={`/dashboard/messages?with=${next.vendor.id}`} className="inline-flex h-10 items-center gap-1.5 rounded-lg border-2 border-white/30 px-4 text-[14px] font-bold text-white transition hover:bg-white/10">
              <MessageCircle className="size-4" /> Message
            </Link>
            <Link href={`/dashboard/bookings/${next.id}`} className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-white px-4 text-[14px] font-bold text-forest transition hover:bg-mint">
              View Booking <ArrowRight className="size-4" />
            </Link>
          </div>
        </section>
      )}

      {/* Stats */}
      <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {stats.map(({ icon: Icon, label, value, href }) => (
          <Link key={label} href={href} className={cn(portalCard, "flex items-center gap-3 p-3 transition sm:p-4 hover:border-primary/50")}>
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-mint text-primary sm:size-11"><Icon className="size-5" /></span>
            <span className="min-w-0">
              <span className="block text-[22px] sm:text-[24px] font-extrabold leading-none text-ink">{value}</span>
              <span className="mt-1 block text-[13px] font-semibold text-ink/80">{label}</span>
            </span>
          </Link>
        ))}
      </section>

      <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
        {/* Active bookings */}
        <section className={portalCard}>
          <div className="flex items-center justify-between gap-3 border-b-2 border-line px-4 py-3">
            <h3 className="text-[18px] font-extrabold tracking-tight text-ink">Active Bookings</h3>
            <Link href="/dashboard/bookings" className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-[14px] font-bold text-primary hover:underline">
              See all <ArrowRight className="size-4" />
            </Link>
          </div>
          {active.length ? (
            <div className="divide-y-2 divide-line">
              {active.map((b) => <BookingRow key={b.id} b={b} />)}
            </div>
          ) : (
            <div className="p-6 text-center">
              <p className="font-bold text-ink">No active bookings</p>
              <p className="text-[14px] text-ink/80">Find a professional and book a visit.</p>
            </div>
          )}
        </section>

        {children}
      </div>
    </>
  );
}
