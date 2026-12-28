import type { Metadata } from "next";
import { PageHeader } from "@/components/portal-ui";
import { CityManager } from "./city-manager";

/** Signed-in only: the sign-in check runs in the browser, so Next cannot prerender this page to validate it. */
export const instant = false;

export const metadata: Metadata = { title: "Cities and Areas" };

export default function AdminCitiesPage() {
  return (
    <div className="mx-auto max-w-[1180px]">
      <PageHeader title="Cities and Areas" subtitle="Where KaamSet works. Customers and vendors can only pick live cities and areas." />
      <CityManager />
    </div>
  );
}
