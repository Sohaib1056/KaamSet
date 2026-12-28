import { Suspense } from "react";
import { RequireAuth } from "@/components/require-auth";
import { CustomerShell } from "./customer-shell";

/** Customer portal: sign in as a customer required. Uses its own sidebar instead of the public header and footer. */
export default function CustomerPortalLayout({ children }: { children: React.ReactNode }) {
  return (
    // RequireAuth reads the address, which pages such as /dashboard/bookings/<id> only know at request time.
    <Suspense fallback={null}>
      <RequireAuth role="customer">
        <CustomerShell>{children}</CustomerShell>
      </RequireAuth>
    </Suspense>
  );
}
