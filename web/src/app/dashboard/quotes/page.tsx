import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { PageHeader, primaryBtn } from "@/components/portal-ui";
import { QuoteList } from "./quote-list";

/** Signed-in only: the sign-in check runs in the browser, so Next cannot prerender this page to validate it. */
export const instant = false;

export const metadata: Metadata = { title: "My Quotations" };

export default function QuotesPage() {
  return (
    <div className="mx-auto max-w-[1180px]">
      <PageHeader title="My Quotations" subtitle="Rough price ranges from professionals. The final price is agreed after they check the work.">
        <Link href="/vendors" className={primaryBtn}><Search className="size-4" /> Ask Another Professional</Link>
      </PageHeader>
      <QuoteList />
    </div>
  );
}
