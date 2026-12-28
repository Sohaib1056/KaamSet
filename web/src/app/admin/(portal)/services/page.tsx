import type { Metadata } from "next";
import { PageHeader } from "@/components/portal-ui";
import { ServiceQueue } from "./service-queue";

/** Signed-in only: the sign-in check runs in the browser, so Next cannot prerender this page to validate it. */
export const instant = false;

export const metadata: Metadata = { title: "Service Approvals" };

export default function AdminServicesPage() {
  return (
    <div className="mx-auto max-w-[1180px]">
      <PageHeader title="Service Approvals" subtitle="New and edited services wait here until you approve them." />
      <ServiceQueue />
    </div>
  );
}
