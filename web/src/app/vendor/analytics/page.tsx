import type { Metadata } from "next";
import { PageHeader } from "@/components/portal-ui";
import { AnalyticsView } from "./analytics-view";

/** Signed-in only: the sign-in check runs in the browser, so Next cannot prerender this page to validate it. */
export const instant = false;

export const metadata: Metadata = { title: "Analytics" };

export default function VendorAnalyticsPage() {
  return (
    <div className="mx-auto max-w-[1180px]">
      <PageHeader title="Analytics" subtitle="How customers find you, and how many of them book." />
      <AnalyticsView />
    </div>
  );
}
