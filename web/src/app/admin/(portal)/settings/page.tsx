import type { Metadata } from "next";
import { PageHeader } from "@/components/portal-ui";
import { AdminSettings } from "./admin-settings";

/** Signed-in only: the sign-in check runs in the browser, so Next cannot prerender this page to validate it. */
export const instant = false;

export const metadata: Metadata = { title: "Settings" };

export default function AdminSettingsPage() {
  return (
    <div className="mx-auto max-w-[1180px]">
      <PageHeader title="Settings" subtitle="Website contact details, plan prices, the admin team and security." />
      <AdminSettings />
    </div>
  );
}
