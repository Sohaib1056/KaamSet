import type { Metadata } from "next";
import { RequireAuth } from "@/components/require-auth";
import { AdminShell } from "./admin-shell";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Super admin portal: admin sign in required. Never linked from the public website. */
export default function AdminPortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <RequireAuth role="admin">
      <AdminShell>{children}</AdminShell>
    </RequireAuth>
  );
}
