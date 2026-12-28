import Link from "next/link";
import { CalendarDays, ChevronRight, MapPin, RotateCcw } from "lucide-react";
import { StatusBadge } from "@/components/ui";
import { dayLabel, statusLabel, timeLabel, type CustomerBooking } from "@/lib/bookings";
import { formatPKR, unsplash } from "@/lib/utils";
import { Photo } from "@/components/photo";

/** One booking in a list: links to its detail page. Past bookings also get "Book again". */
export function BookingRow({ b }: { b: CustomerBooking }) {
  const v = b.vendor;
  const past = b.status === "completed" || b.status === "cancelled";
  return (
    <div className="flex items-center gap-2 pr-3 transition hover:bg-mint/50">
      <Link
        href={`/dashboard/bookings/${b.id}`}
        className="group flex min-w-0 flex-1 items-center gap-3 py-3.5 pl-4"
      >
        <span className="relative size-12 shrink-0 overflow-hidden rounded-xl bg-mint">
          {v.photo && <Photo src={unsplash(v.photo, 120)} alt="" fill sizes="48px" className="object-cover" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-[16px] font-extrabold text-ink group-hover:text-primary">
              {b.service.title}
            </span>
            <StatusBadge status={statusLabel[b.status]} />
          </span>
          <span className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[13px] text-ink/80">
            <span className="font-semibold text-ink">{v.name}</span>
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="size-3.5" /> {dayLabel(b.visitStart)}, {timeLabel(b.visitStart)}
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3.5" /> {b.area}
            </span>
            <span>
              {b.agreedPrice
                ? `${formatPKR(b.agreedPrice)} agreed`
                : "Price not agreed yet"}
            </span>
          </span>
        </span>
        {!past && (
          <ChevronRight className="size-5 shrink-0 text-ink/50 group-hover:text-primary" />
        )}
      </Link>
      {past && (
        <Link
          href={`/dashboard/book/${v.id}?again=${b.id}`}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border-2 border-primary/30 bg-white px-3 text-[13px] font-bold text-primary transition hover:border-primary hover:bg-mint"
        >
          <RotateCcw className="size-4" />{" "}
          <span className="hidden sm:inline">Book Again</span>
          <span className="sm:hidden">Again</span>
        </Link>
      )}
    </div>
  );
}
