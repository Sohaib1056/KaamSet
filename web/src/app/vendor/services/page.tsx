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
      <div className="max-lg:hidden">
      <PageHeader title="My Services" subtitle="Add every service you offer. Our team checks each new service before it goes live.">
        <Link href="/vendor/services/new" className={primaryBtn}>
          <Plus className="size-4" /> Add Service
        </Link>
      </PageHeader>
      </div>
      <ServicesList />
      {/* Phones: the add button floats above the tabs, as in an app */}
      <Link
        href="/vendor/services/new"
        className="fixed bottom-[calc(76px+env(safe-area-inset-bottom))] right-4 z-30 inline-flex h-12 items-center gap-2 rounded-full bg-primary pl-4 pr-5 text-[15px] font-bold text-white shadow-[0_12px_28px_-10px_rgba(21,128,61,0.8)] active:bg-primary-hover lg:hidden"
      >
        <Plus className="size-5" /> Add Service
      </Link>
    </div>
  );
}
