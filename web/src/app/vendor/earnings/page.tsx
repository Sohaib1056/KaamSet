import type { Metadata } from "next";
import { PageHeader } from "@/components/portal-ui";
import { EarningsView } from "./earnings-view";

/** Signed-in only: the sign-in check runs in the browser, so Next cannot prerender this page to validate it. */
export const instant = false;

export const metadata: Metadata = { title: "Earnings" };

export default function VendorEarningsPage() {
  return (
    <div className="mx-auto max-w-[1180px]">
      <PageHeader title="Earnings" subtitle="Cash customers paid you for finished jobs, as you recorded it." />
      <EarningsView />
    </div>
  );
}
