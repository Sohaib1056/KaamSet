"use client";

import { usePathname } from "next/navigation";

/** Portals and the app start screen have their own menus, so the public header, footer and bottom bar are hidden there. */
const portals = ["/vendor", "/admin", "/dashboard", "/messages", "/app"];

export function PublicOnly({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  if (portals.some((p) => path === p || path.startsWith(p + "/"))) return null;
  return <>{children}</>;
}
