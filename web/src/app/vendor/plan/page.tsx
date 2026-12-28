import type { Metadata } from "next";
import { PlanView } from "./plan-view";

/** Signed-in only: the sign-in check runs in the browser, so Next cannot prerender this page to validate it. */
export const instant = false;

export const metadata: Metadata = { title: "My Plan" };

export default function VendorPlanPage() {
  return <PlanView />;
}
