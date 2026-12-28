import type { Metadata } from "next";
import { Suspense } from "react";
import { ChatView } from "./chat-view";

/** Signed-in only: the sign-in check runs in the browser, so Next cannot prerender this page to validate it. */
export const instant = false;

export const metadata: Metadata = { title: "Messages" };

export default function CustomerMessagesPage() {
  return (
    <Suspense>
      <ChatView />
    </Suspense>
  );
}
