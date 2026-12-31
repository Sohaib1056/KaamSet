"use client";

import Link from "next/link";
import { CalendarDays, ChevronRight, ClipboardList, Clock, MapPin, Users } from "lucide-react";
import { LoadState, portalCard, primaryBtn } from "@/components/portal-ui";
import { whenLabel } from "@/lib/bookings";
import { postStatusLabel, type JobPost, type JobPostStatus } from "@/lib/job-posts";
import { useRealtime } from "@/lib/realtime";
import { useApi } from "@/lib/use-api";
import { cn, formatPKR } from "@/lib/utils";

const postTone: Record<JobPostStatus, string> = {
  open: "bg-mint text-primary",
  hired: "bg-sky-50 text-sky-700",
  closed: "bg-gray-100 text-ink/80",
};

export function JobPostList() {
  const { data, error, reload } = useApi<JobPost[]>("/job-posts");
  // Reload when the other side changes something (a new notice arrives).
  useRealtime("notification:new", reload);
  if (!data) return <LoadState error={error} onRetry={reload} />;
  if (!data.length) {
    return (
      <div className={cn(portalCard, "flex flex-col items-center gap-2 p-10 text-center")}>
        <span className="grid size-12 place-items-center rounded-2xl bg-mint text-primary"><ClipboardList className="size-6" /></span>
        <p className="text-[17px] font-extrabold text-ink">You have not posted a need yet</p>
        <p className="max-w-sm text-[14px] text-ink/80">Describe the work and professionals near you reply with their price.</p>
        <Link href="/dashboard/post-job" className={cn(primaryBtn, "mt-2")}>Post Your Need</Link>
      </div>
    );
  }
  return (
      <div className="space-y-3">
        {data.map((j) => {
          const fresh = j.offers.filter((o) => o.status === "new").length;
          return (
            <Link key={j.id} href={`/dashboard/jobs/${j.id}`} className={cn(portalCard, "group flex items-center gap-4 p-4 transition hover:border-primary/50 max-sm:gap-2 max-sm:p-3.5")}>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-[17px] font-extrabold text-ink group-hover:text-primary max-sm:text-[16px]">{j.title}</h3>
                  <span className={cn("rounded-full px-2.5 py-0.5 text-[12px] font-bold", postTone[j.status])}>{postStatusLabel[j.status]}</span>
                </div>
                <p className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[13px] text-ink/80">
                  <span className="font-semibold text-ink">{j.category.name}</span>
                  <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" /> {j.area}</span>
                  <span className="inline-flex items-center gap-1"><CalendarDays className="size-3.5" /> {j.whenNeeded}</span>
                  {j.budget && <span>Budget about {formatPKR(j.budget)}</span>}
                  <span className="inline-flex items-center gap-1"><Clock className="size-3.5" /> Posted {whenLabel(j.createdAt)}</span>
                </p>
                {/* Phones: the replies count under the details */}
                <span className={cn("mt-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-bold sm:hidden", fresh ? "bg-primary text-white" : "bg-gray-100 text-ink")}>
                  <Users className="size-3.5" /> {j.status === "open" ? `${fresh} new ${fresh === 1 ? "reply" : "replies"}` : `${j.offers.length} ${j.offers.length === 1 ? "reply" : "replies"}`}
                </span>
              </div>
              <span className={cn("hidden shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-[14px] font-bold sm:inline-flex", fresh ? "bg-primary text-white" : "bg-gray-100 text-ink")}>
                <Users className="size-4" /> {j.status === "open" ? `${fresh} new ${fresh === 1 ? "reply" : "replies"}` : `${j.offers.length} ${j.offers.length === 1 ? "reply" : "replies"}`}
              </span>
              <ChevronRight className="size-5 shrink-0 text-ink/50 group-hover:text-primary" />
            </Link>
          );
        })}
      </div>
  );
}
