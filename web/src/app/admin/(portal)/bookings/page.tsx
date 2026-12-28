import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/portal-ui";
import { BookingDesk } from "./booking-desk";

/** Signed-in only: the sign-in check runs in the browser, so Next cannot prerender this page to validate it. */
export const instant = false;

export const metadata: Metadata = { title: "Bookings" };

export default function AdminBookingsPage() {
  return (
    <div className="mx-auto max-w-[1280px]">
      <PageHeader title="Bookings" subtitle="Every booking between customers and vendors. Step in when something is stuck." />
      <Suspense>
        <BookingDesk />
      </Suspense>
    </div>
  );
}
