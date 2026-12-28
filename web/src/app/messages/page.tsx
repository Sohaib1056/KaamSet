import type { Metadata } from "next";
import { Suspense } from "react";
import { RequireAuth } from "@/components/require-auth";
import { OpenMessages } from "./open-messages";

/** Signed-in only: the sign-in check runs in the browser, so Next cannot prerender this page to validate it. */
export const instant = false;

export const metadata: Metadata = { title: "Messages" };

/** Old short link: sends each account to the messages page of its own portal. */
export default function MessagesPage() {
  return (
    <RequireAuth>
      <Suspense>
        <OpenMessages />
      </Suspense>
    </RequireAuth>
  );
}
