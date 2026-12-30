import type { Metadata } from "next";
import { PageHeader } from "@/components/portal-ui";
import { QuoteDesk } from "./quote-desk";

/** Signed-in only: the sign-in check runs in the browser, so Next cannot prerender this page to validate it. */
export const instant = false;

export const metadata: Metadata = { title: "Quote Requests" };

export default function VendorQuotesPage() {
  return (
    <div className="mx-auto max-w-[1080px]">
      <div className="max-lg:hidden">
        <PageHeader title="Quote Requests" subtitle="Customers asking you for a rough price. A quick, clear reply often turns into a booking." />
      </div>
      <QuoteDesk />
    </div>
  );
}
