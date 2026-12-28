import type { Metadata } from "next";
import { PageHeader } from "@/components/portal-ui";
import { VendorTable } from "./vendor-table";

/** Signed-in only: the sign-in check runs in the browser, so Next cannot prerender this page to validate it. */
export const instant = false;

export const metadata: Metadata = { title: "Vendors" };

export default function AdminVendorsPage() {
  return (
    <div className="mx-auto max-w-[1180px]">
      <PageHeader title="Vendors" subtitle="Everyone who offers services on KaamSet." />
      <VendorTable />
    </div>
  );
}
