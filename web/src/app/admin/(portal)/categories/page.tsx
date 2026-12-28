import type { Metadata } from "next";
import { PageHeader } from "@/components/portal-ui";
import { CategoryManager } from "./category-manager";

/** Signed-in only: the sign-in check runs in the browser, so Next cannot prerender this page to validate it. */
export const instant = false;

export const metadata: Metadata = { title: "Categories" };

export default function AdminCategoriesPage() {
  return (
    <div className="mx-auto max-w-[1180px]">
      <PageHeader title="Categories" subtitle="The services customers can search for. Hidden categories do not show on the website." />
      <CategoryManager />
    </div>
  );
}
