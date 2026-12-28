import type { Metadata } from "next";
import { PageHeader } from "@/components/portal-ui";
import { ReportView } from "./report-view";

/** Signed-in only: the sign-in check runs in the browser, so Next cannot prerender this page to validate it. */
export const instant = false;

export const metadata: Metadata = { title: "Reports" };

export default function AdminReportsPage() {
  return (
    <div className="mx-auto max-w-[1180px]">
      <PageHeader title="Reports" subtitle="How KaamSet is doing: bookings, cash paid to vendors and plan income." />
      <ReportView />
    </div>
  );
}
