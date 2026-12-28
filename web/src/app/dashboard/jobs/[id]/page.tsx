import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadState } from "@/components/portal-ui";
import { JobOffers } from "./job-offers";

/** Signed-in only: the sign-in check runs in the browser, so Next cannot prerender this page to validate it. */
export const instant = false;

export const metadata: Metadata = { title: "My Need" };

export default function JobPostPage() {
  return (
    <Suspense fallback={<LoadState />}>
      <JobOffers />
    </Suspense>
  );
}
