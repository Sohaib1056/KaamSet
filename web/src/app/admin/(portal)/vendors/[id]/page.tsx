import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { VendorDetail } from "./vendor-detail";

/** Signed-in only: the sign-in check runs in the browser, so Next cannot prerender this page to validate it. */
export const instant = false;

export const metadata: Metadata = { title: "Vendor" };

export default function AdminVendorPage() {
  return (
    <div className="mx-auto max-w-[1180px]">
      <Link href="/admin/vendors" className="mb-3 inline-flex items-center gap-1.5 text-[14px] font-semibold text-ink/80 hover:text-primary">
        <ArrowLeft className="size-4" /> All vendors
      </Link>
      <Suspense>
        <VendorDetail />
      </Suspense>
    </div>
  );
}
