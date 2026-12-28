import type { Metadata } from "next";
import { PageHeader } from "@/components/portal-ui";
import { VendorSettings } from "./vendor-settings";

/** Signed-in only: the sign-in check runs in the browser, so Next cannot prerender this page to validate it. */
export const instant = false;

export const metadata: Metadata = { title: "Settings" };

export default function VendorSettingsPage() {
  return (
    <div className="mx-auto max-w-[1180px]">
      <PageHeader title="Settings" subtitle="Your account, alerts and when you take new work." />
      <VendorSettings />
    </div>
  );
}
