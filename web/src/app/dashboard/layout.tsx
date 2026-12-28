import { RequireAuth } from "@/components/require-auth";
import { CustomerShell } from "./customer-shell";

/** Customer portal: sign in as a customer required. Uses its own sidebar instead of the public header and footer. */
export default function CustomerPortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <RequireAuth role="customer">
      <CustomerShell>{children}</CustomerShell>
    </RequireAuth>
  );
}
