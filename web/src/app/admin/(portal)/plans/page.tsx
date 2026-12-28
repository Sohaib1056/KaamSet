import type { Metadata } from "next";
import { PageHeader } from "@/components/portal-ui";
import { PlanRequests } from "./plan-requests";

/** Signed-in only: the sign-in check runs in the browser, so Next cannot prerender this page to validate it. */
export const instant = false;

export const metadata: Metadata = { title: "Plans and Boosts" };

export default function AdminPlansPage() {
  return (
    <div className="mx-auto max-w-[1180px]">
      <PageHeader title="Plans and Boosts" subtitle="Call the vendor, collect payment outside the app, then activate the plan here." />
      <PlanRequests />
    </div>
  );
}
