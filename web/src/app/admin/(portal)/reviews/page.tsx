import type { Metadata } from "next";
import { PageHeader } from "@/components/portal-ui";
import { ReviewDesk } from "./review-desk";

/** Signed-in only: the sign-in check runs in the browser, so Next cannot prerender this page to validate it. */
export const instant = false;

export const metadata: Metadata = { title: "Reviews" };

export default function AdminReviewsPage() {
  return (
    <div className="mx-auto max-w-[1080px]">
      <PageHeader title="Reviews" subtitle="Check reported and suspicious reviews. Hide only what breaks the rules, never a fair low rating." />
      <ReviewDesk />
    </div>
  );
}
