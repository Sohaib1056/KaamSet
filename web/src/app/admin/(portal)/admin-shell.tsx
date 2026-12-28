"use client";

import { createContext, useContext } from "react";
import { BadgeCheck, BarChart3, CalendarCheck, Crown, Wallet, Flag, LayoutDashboard, MapPinned, Settings, Star, Store, Tags, Users, Wrench } from "lucide-react";
import { PortalShell, type PortalConfig, type PortalLink } from "@/components/portal-shell";
import { LoadState } from "@/components/portal-ui";
import { useApi } from "@/lib/use-api";
import type { AdminArea, AdminMe } from "@/lib/admin-api";

const dashboard = { href: "/admin", label: "Dashboard", icon: LayoutDashboard };
const vendors = { href: "/admin/vendors", label: "Vendors", icon: Store };
const verification = { href: "/admin/verification", label: "Verification", short: "Checks", icon: BadgeCheck };
const services = { href: "/admin/services", label: "Service approvals", short: "Services", icon: Wrench };
const bookings = { href: "/admin/bookings", label: "Bookings", icon: CalendarCheck };
const complaints = { href: "/admin/complaints", label: "Complaints", icon: Flag };

const groups: PortalLink[][] = [
  [dashboard, bookings, vendors, verification, services, { href: "/admin/plans", label: "Plans and boosts", icon: Crown }, { href: "/admin/cash", label: "Cash records", icon: Wallet }],
  [
    complaints,
    { href: "/admin/reviews", label: "Reviews", icon: Star },
    { href: "/admin/customers", label: "Customers", icon: Users },
    { href: "/admin/categories", label: "Categories", icon: Tags },
    { href: "/admin/cities", label: "Cities and areas", icon: MapPinned },
    { href: "/admin/reports", label: "Reports", icon: BarChart3 },
    { href: "/admin/settings", label: "Settings", icon: Settings },
  ],
];

/** "/admin/vendors/x" → "vendors"; "/admin" → "dashboard". */
const areaOf = (href: string) => (href.split("/")[2] ?? "dashboard") as AdminArea;

const MeContext = createContext<AdminMe | null>(null);

/** The signed-in admin and the pages their role opens. */
export function useAdminMe() {
  return useContext(MeContext)!;
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { data: me, error, reload } = useApi<AdminMe>("/admin/me");
  if (!me) return <LoadState error={error} onRetry={reload} />;

  const allowed = (l: PortalLink) => me.areas.includes(areaOf(l.href));
  const mine = groups.map((g) => g.filter(allowed)).filter((g) => g.length);
  const bar = [dashboard, vendors, verification, services, bookings, complaints].filter(allowed).slice(0, 4);
  const config: PortalConfig = {
    label: `Admin · ${me.role}`,
    home: dashboard.href,
    profileHref: me.areas.includes("settings") ? "/admin/settings" : "/admin",
    tone: "bg-[#0a1f15]",
    fallbackName: "KaamSet admin",
    groups: mine,
    mobileBar: bar,
  };
  return (
    <MeContext.Provider value={me}>
      <PortalShell config={config}>{children}</PortalShell>
    </MeContext.Provider>
  );
}
