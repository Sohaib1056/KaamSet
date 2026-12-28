import type { Metadata } from "next";
import { ServiceForm } from "../service-form";

/** Signed-in only: the sign-in check runs in the browser, so Next cannot prerender this page to validate it. */
export const instant = false;

export const metadata: Metadata = { title: "Add Service" };

export default function NewServicePage() {
  return <ServiceForm />;
}
