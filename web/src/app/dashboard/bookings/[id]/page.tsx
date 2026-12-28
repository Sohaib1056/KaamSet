import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadState } from "@/components/portal-ui";
import { BookingDetail } from "./booking-detail";

/** Signed-in only: the sign-in check runs in the browser, so Next cannot prerender this page to validate it. */
export const instant = false;

export const metadata: Metadata = { title: "Booking" };

export default function BookingPage() {
  return (
    <Suspense fallback={<LoadState />}>
      <BookingDetail />
    </Suspense>
  );
}
