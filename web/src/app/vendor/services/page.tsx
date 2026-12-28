import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { PageHeader, primaryBtn } from "@/components/portal-ui";
import { ServicesList } from "./services-list";

/** Signed-in only: the sign-in check runs in the browser, so Next cannot prerender this page to validate it. */
export const instant = false;

export const metadata: Metadata = { title: "My Services" };

export default function VendorServicesPage() {
  return (
    <div className="mx-auto max-w-[1180px]">
      <PageHeader title="My Services" subtitle="Add every service you offer. Our team checks each new service before it goes live.">
        <Link href="/vendor/services/new" className={primaryBtn}>
          <Plus className="size-4" /> Add Service
        </Link>
      </PageHeader>
      <ServicesList />
    </div>
  );
}
