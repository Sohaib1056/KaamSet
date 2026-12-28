import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadState, PageHeader } from "@/components/portal-ui";
import { JobList } from "./job-list";

/** Signed-in only: the sign-in check runs in the browser, so Next cannot prerender this page to validate it. */
export const instant = false;

export const metadata: Metadata = { title: "Bookings" };

export default function VendorRequestsPage() {
  return (
    <div className="mx-auto max-w-[1180px]">
      <PageHeader title="Bookings" subtitle="Accept new requests quickly. Customers book the professional who replies first." />
      <Suspense fallback={<LoadState />}>
        <JobList />
      </Suspense>
    </div>
  );
}
