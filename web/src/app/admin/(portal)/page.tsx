import type { Metadata } from "next";
import { DashboardView } from "./dashboard-view";

/** Signed-in only: the sign-in check runs in the browser, so Next cannot prerender this page to validate it. */
export const instant = false;

export const metadata: Metadata = { title: "Admin Dashboard" };

export default function AdminDashboard() {
  return <DashboardView />;
}
