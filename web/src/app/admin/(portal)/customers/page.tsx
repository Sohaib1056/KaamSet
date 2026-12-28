import type { Metadata } from "next";
import { PageHeader } from "@/components/portal-ui";
import { CustomerTable } from "./customer-table";

/** Signed-in only: the sign-in check runs in the browser, so Next cannot prerender this page to validate it. */
export const instant = false;

export const metadata: Metadata = { title: "Customers" };

export default function AdminCustomersPage() {
  return (
    <div className="mx-auto max-w-[1180px]">
      <PageHeader title="Customers" subtitle="Everyone who books services on KaamSet." />
      <CustomerTable />
    </div>
  );
}
