import type { Metadata } from "next";
import { CustomerAccount } from "../customer-shell";

/** Signed-in only: the sign-in check runs in the browser, so Next cannot prerender this page to validate it. */
export const instant = false;

export const metadata: Metadata = { title: "Account" };

export default function CustomerAccountPage() {
  return <CustomerAccount />;
}
