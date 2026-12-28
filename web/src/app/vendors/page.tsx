import type { Metadata } from "next";
import { Suspense } from "react";
import { listCategories, listCities, listVendors } from "@/lib/catalog";
import { VendorSearch } from "./vendor-search";

export const metadata: Metadata = { title: "Find Professionals" };

export default async function VendorsPage() {
  const [vendors, categories, cities] = await Promise.all([listVendors(), listCategories(), listCities()]);
  return (
    <Suspense fallback={<div className="container-page py-16 text-muted">Loading professionals…</div>}>
      <VendorSearch vendors={vendors} categories={categories} cities={cities} />
    </Suspense>
  );
}
