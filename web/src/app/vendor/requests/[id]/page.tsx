import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadState } from "@/components/portal-ui";
import { JobDetail } from "./job-detail";

/** Signed-in only: the sign-in check runs in the browser, so Next cannot prerender this page to validate it. */
export const instant = false;

export const metadata: Metadata = { title: "Booking" };

export default function VendorJobPage() {
  return (
    <div className="mx-auto max-w-[1180px]">
      <Suspense fallback={<LoadState />}>
        <JobDetail />
      </Suspense>
    </div>
  );
}
