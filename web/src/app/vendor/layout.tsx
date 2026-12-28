import { Suspense } from "react";
import { RequireAuth } from "@/components/require-auth";
import { VendorShell } from "./vendor-shell";

/** Vendor portal: sign in as a vendor required. Uses its own sidebar instead of the public header and footer. */
export default function VendorPortalLayout({ children }: { children: React.ReactNode }) {
  return (
    // RequireAuth reads the address, which pages such as /vendor/services/<id> only know at request time.
    <Suspense fallback={null}>
      <RequireAuth role="vendor">
        <VendorShell>{children}</VendorShell>
      </RequireAuth>
    </Suspense>
  );
}
