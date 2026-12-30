import type { Metadata } from "next";
import { PageHeader } from "@/components/portal-ui";
import { JobBoard } from "./job-board";

/** Signed-in only: the sign-in check runs in the browser, so Next cannot prerender this page to validate it. */
export const instant = false;

export const metadata: Metadata = { title: "Customer Needs" };

export default function VendorJobsPage() {
  return (
    <div className="mx-auto max-w-[1180px]">
      <div className="max-lg:hidden">
        <PageHeader title="Customer Needs" subtitle="Customers near you posted what they need. Send an offer to win the work." />
      </div>
      <JobBoard />
    </div>
  );
}
