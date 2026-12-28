import type { Metadata } from "next";
import { PageHeader } from "@/components/portal-ui";
import { SavedList } from "./saved-list";

/** Signed-in only: the sign-in check runs in the browser, so Next cannot prerender this page to validate it. */
export const instant = false;

export const metadata: Metadata = { title: "Saved Professionals" };

export default function SavedPage() {
  return (
    <div className="mx-auto max-w-[1180px]">
      <PageHeader title="Saved Professionals" subtitle="Professionals you liked, ready to book again." />
      <SavedList />
    </div>
  );
}
