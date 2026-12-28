import type { Metadata } from "next";
import { PageHeader } from "@/components/portal-ui";
import { VerifyQueue } from "./verify-queue";

/** Signed-in only: the sign-in check runs in the browser, so Next cannot prerender this page to validate it. */
export const instant = false;

export const metadata: Metadata = { title: "Verification" };

export default function AdminVerificationPage() {
  return (
    <div className="mx-auto max-w-[1180px]">
      <PageHeader title="Verification Checks" subtitle="Check each document carefully. The badge tells customers exactly what we checked." />
      <VerifyQueue />
    </div>
  );
}
