"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { api, ApiError, type ApiUser } from "@/lib/api";
import { forgetSession, isLeaving, portalHome, signInAs, signInTo, useSession, type Role } from "@/lib/session";

/** Portal pages: send visitors who are not signed in to the sign-in page, then back here. */
export function RequireAuth({ role, children }: { role?: Role; children: React.ReactNode }) {
  const { ready, session } = useSession();
  const router = useRouter();
  const path = usePathname();
  const allowed = !!session && (!role || session.role === role);

  useEffect(() => {
    if (!ready || allowed || isLeaving()) return;
    const query = typeof window !== "undefined" ? window.location.search : "";
    const next = path + query;
    // The admin area never opens another portal: anyone who is not an admin goes to the admin sign in.
    if (role === "admin") {
      router.replace(`/admin/login?next=${encodeURIComponent(next)}`);
    } else if (session && session.role !== "admin" && role && session.role !== role) {
      // A customer on a vendor page (or the other way round) goes to their own portal.
      router.replace(portalHome(session.role));
    } else {
      // Not signed in, or an admin on a customer or vendor page: sign in with the right account.
      router.replace(signInTo(next));
    }
  }, [ready, allowed, session, role, router, path]);

  // The cookie is the real sign-in: check it once, and forget a session the API has ended
  // (signed out elsewhere, password reset, account blocked).
  useEffect(() => {
    if (!allowed) return;
    let live = true;
    api<{ user: ApiUser }>("/auth/me")
      .then(({ user }) => live && signInAs(user))
      .catch((err: unknown) => {
        if (live && err instanceof ApiError && err.status === 401) forgetSession();
      });
    return () => {
      live = false;
    };
  }, [allowed]);

  if (!ready || !allowed) {
    return (
      <div className="grid min-h-[50vh] place-items-center text-muted">
        <Loader2 className="size-7 animate-spin text-primary" aria-label="Loading" />
      </div>
    );
  }
  return <>{children}</>;
}
