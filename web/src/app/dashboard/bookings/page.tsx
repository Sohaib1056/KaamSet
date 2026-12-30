import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Search } from "lucide-react";
import { PageHeader, primaryBtn } from "@/components/portal-ui";
import { cn } from "@/lib/utils";
import { BookingList } from "./booking-list";

/** Signed-in only: the sign-in check runs in the browser, so Next cannot prerender this page to validate it. */
export const instant = false;

export const metadata: Metadata = { title: "My Bookings" };

export default function BookingsPage() {
  return (
    <div className="mx-auto max-w-[1180px]">
      <PageHeader title="My Bookings" subtitle="Every visit you have booked, from request to review.">
        <Link href="/vendors" className={cn(primaryBtn, "max-lg:hidden")}><Search className="size-4" /> Book a New Visit</Link>
      </PageHeader>
      <Suspense>
        <BookingList />
      </Suspense>
    </div>
  );
}
