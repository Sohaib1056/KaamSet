import type { Metadata } from "next";
import { Suspense } from "react";
import { GreenHero } from "@/components/green-hero";
import { listCategories, listVendors } from "@/lib/catalog";
import { CompareTable } from "./compare-table";

export const metadata: Metadata = { title: "Compare Professionals" };

export default async function ComparePage() {
  const [vendors, categories] = await Promise.all([listVendors(), listCategories()]);
  return (
    <>
      <GreenHero title="Compare professionals" subtitle="See ratings, experience and checks side by side, then choose the right one." />
      <div className="container-page py-8 md:py-10">
        <Suspense>
          <CompareTable vendors={vendors} categories={categories} />
        </Suspense>
      </div>
    </>
  );
}
