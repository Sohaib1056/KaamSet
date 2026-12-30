import type { Metadata } from "next";
import { AppStart } from "./app-start";

export const metadata: Metadata = { title: "KaamSet App" };

/** Where the installed app opens: signed-in people go to their portal, everyone else sees the welcome screen. */
export default function AppPage() {
  return <AppStart />;
}
