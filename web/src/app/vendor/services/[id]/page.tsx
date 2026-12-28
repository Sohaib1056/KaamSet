import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadState } from "@/components/portal-ui";
import { ServiceForm } from "../service-form";

/** Signed-in only: the sign-in check runs in the browser, so Next cannot prerender this page to validate it. */
export const instant = false;

export const metadata: Metadata = { title: "Edit Service" };

/** The form reads the service id from the address and loads the service in the browser. */
export default function EditServicePage() {
  return (
    <Suspense fallback={<LoadState />}>
      <ServiceForm />
    </Suspense>
  );
}
