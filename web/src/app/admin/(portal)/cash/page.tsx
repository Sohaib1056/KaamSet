import type { Metadata } from "next";
import { PageHeader } from "@/components/portal-ui";
import { CashBook } from "./cash-book";

/** Signed-in only: the sign-in check runs in the browser, so Next cannot prerender this page to validate it. */
export const instant = false;

export const metadata: Metadata = { title: "Cash Records" };

export default function AdminCashPage() {
  return (
    <div className="mx-auto max-w-[1180px]">
      <PageHeader title="Cash Records" subtitle="No money moves through KaamSet. This is the hand-kept record of job cash and plan fees." />
      <CashBook />
    </div>
  );
}
