import type { Metadata } from "next";
import { PageHeader } from "@/components/portal-ui";
import { ReviewList } from "./review-list";

/** Signed-in only: the sign-in check runs in the browser, so Next cannot prerender this page to validate it. */
export const instant = false;

export const metadata: Metadata = { title: "Reviews" };

export default function VendorReviewsPage() {
  return (
    <div className="mx-auto max-w-[1080px]">
      <PageHeader title="Reviews" subtitle="What customers say about your work. A short, polite reply builds trust." />
      <ReviewList />
    </div>
  );
}
