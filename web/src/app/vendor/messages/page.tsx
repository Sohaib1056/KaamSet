import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadState } from "@/components/portal-ui";
import { VendorChat } from "./vendor-chat";

/** Signed-in only: the sign-in check runs in the browser, so Next cannot prerender this page to validate it. */
export const instant = false;

export const metadata: Metadata = { title: "Messages" };

export default function VendorMessagesPage() {
  return (
    <Suspense fallback={<LoadState />}>
      <VendorChat />
    </Suspense>
  );
}
