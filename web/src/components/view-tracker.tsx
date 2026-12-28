"use client";

import { useEffect } from "react";
import { api } from "@/lib/api";
import { useSession } from "@/lib/session";

/** Where the visitor came from, for the vendor's "How they found you". */
function source() {
  try {
    const from = new URL(document.referrer);
    if (from.origin !== window.location.origin) return "direct";
    const path = from.pathname;
    if (path === "/") return "home";
    if (path.startsWith("/vendors")) return "search";
    if (path.startsWith("/services")) return "category";
    if (path.startsWith("/dashboard/jobs")) return "offer";
  } catch {
    // No referrer: typed in, shared in WhatsApp, or a bookmark.
  }
  return "direct";
}

/** Notes one view of a professional's profile or service page. Vendors and admins looking around are not counted. */
export function ViewTracker({ vendor, service }: { vendor: string; service?: string }) {
  const { session } = useSession();
  const role = session?.role;
  useEffect(() => {
    if (role === "vendor" || role === "admin") return;
    void api(`/vendors/${encodeURIComponent(vendor)}/views`, { method: "POST", body: { source: source(), service } }).catch(() => {});
  }, [vendor, service, role]);
  return null;
}
