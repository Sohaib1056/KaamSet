"use client";

import { CalendarCheck, CircleUserRound, ClipboardList, FileText, Heart, House, MessageCircle, Plus, Search, SquarePen, UserRound } from "lucide-react";
import { AppAccount } from "@/components/app-account";
import { PortalShell, type PortalConfig } from "@/components/portal-shell";

const home = { href: "/dashboard", label: "Home", icon: House };
const bookings = { href: "/dashboard/bookings", label: "My bookings", short: "Bookings", icon: CalendarCheck };
const messages = { href: "/dashboard/messages", label: "Messages", icon: MessageCircle };
const profile = { href: "/dashboard/profile", label: "My profile", short: "Profile", icon: UserRound };

const config: PortalConfig = {
  label: "My KaamSet",
  home: home.href,
  profileHref: profile.href,
  tone: "bg-forest",
  fallbackName: "KaamSet user",
  groups: [
    [
      home,
      bookings,
      { href: "/dashboard/quotes", label: "My quotations", icon: FileText },
      { href: "/dashboard/jobs", label: "My needs", icon: ClipboardList },
      messages,
      { href: "/dashboard/saved", label: "Saved", icon: Heart },
      { href: "/dashboard/post-job", label: "Post your need", icon: SquarePen },
    ],
    [{ href: "/vendors", label: "Find professionals", icon: Search }, profile],
  ],
  mobileBar: [home, bookings, messages, profile],
  app: {
    tabs: [home, bookings, messages, { href: "/dashboard/account", label: "Account", icon: CircleUserRound }],
    action: { href: "/dashboard/post-job", label: "Post your need", short: "Post Need", icon: Plus },
  },
};

/** The Account tab of the app. */
export function CustomerAccount() {
  return <AppAccount config={config} />;
}

export function CustomerShell({ children }: { children: React.ReactNode }) {
  return <PortalShell config={config}>{children}</PortalShell>;
}
