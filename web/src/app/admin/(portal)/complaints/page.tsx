import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/portal-ui";
import { ComplaintDesk } from "./complaint-desk";

/** Signed-in only: the sign-in check runs in the browser, so Next cannot prerender this page to validate it. */
export const instant = false;

export const metadata: Metadata = { title: "Complaints" };

export default function AdminComplaintsPage() {
  return (
    <div className="mx-auto max-w-[1180px]">
      <PageHeader title="Complaints" subtitle="Problems reported by customers and vendors. Call both sides before you decide." />
      <Suspense>
        <ComplaintDesk />
      </Suspense>
    </div>
  );
}
