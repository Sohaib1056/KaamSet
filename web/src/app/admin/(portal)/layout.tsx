import type { Metadata } from "next";
import { Suspense } from "react";
import { RequireAuth } from "@/components/require-auth";
import { AdminShell } from "./admin-shell";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Super admin portal: admin sign in required. Never linked from the public website. */
export default function AdminPortalLayout({ children }: { children: React.ReactNode }) {
  return (
    // RequireAuth reads the address, which pages such as /admin/customers/<id> only know at request time.
    <Suspense fallback={null}>
      <RequireAuth role="admin">
        <AdminShell>{children}</AdminShell>
      </RequireAuth>
    </Suspense>
  );
}
