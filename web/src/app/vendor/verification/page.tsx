import type { Metadata } from "next";
import { VerificationView } from "./verification-view";

/** Signed-in only: the sign-in check runs in the browser, so Next cannot prerender this page to validate it. */
export const instant = false;

export const metadata: Metadata = { title: "Verification" };

export default function VendorVerificationPage() {
  return <VerificationView />;
}
