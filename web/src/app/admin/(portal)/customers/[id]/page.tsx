import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { CustomerDetail } from "./customer-detail";

/** Signed-in only: the sign-in check runs in the browser, so Next cannot prerender this page to validate it. */
export const instant = false;

export const metadata: Metadata = { title: "Customer" };

export default function AdminCustomerPage() {
  return (
    <div className="mx-auto max-w-[1180px] space-y-3">
      <Link href="/admin/customers" className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-ink/80 hover:text-primary">
        <ArrowLeft className="size-4" /> All customers
      </Link>
      <Suspense>
        <CustomerDetail />
      </Suspense>
    </div>
  );
}
