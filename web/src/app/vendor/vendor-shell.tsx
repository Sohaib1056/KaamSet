"use client";

import { BarChart3, BriefcaseBusiness, CircleUserRound, Crown, FileText, House, Images, Inbox, MessageCircle, Settings, ShieldCheck, Star, UserRound, Wallet, Wrench } from "lucide-react";
import { AppAccount } from "@/components/app-account";
import { PortalShell, type PortalConfig } from "@/components/portal-shell";

const home = { href: "/vendor/dashboard", label: "Home", icon: House };
const profile = { href: "/vendor/profile", label: "Profile", icon: UserRound };
const services = { href: "/vendor/services", label: "My services", short: "Services", icon: Wrench };
const bookings = { href: "/vendor/requests", label: "Bookings", icon: Inbox };
const messages = { href: "/vendor/messages", label: "Messages", icon: MessageCircle };

const config: PortalConfig = {
  label: "Vendor portal",
  home: home.href,
  profileHref: profile.href,
  tone: "bg-forest",
  fallbackName: "KaamSet vendor",
  groups: [
    [
      home,
      bookings,
      { href: "/vendor/quotes", label: "Quote requests", icon: FileText },
      { href: "/vendor/jobs", label: "Customer needs", icon: BriefcaseBusiness },
      profile,
      services,
      { href: "/vendor/portfolio", label: "Portfolio", icon: Images },
      { href: "/vendor/verification", label: "Verification", icon: ShieldCheck },
      { href: "/vendor/plan", label: "My plan", icon: Crown },
    ],
    [messages, { href: "/vendor/earnings", label: "Earnings", icon: Wallet }, { href: "/vendor/analytics", label: "Analytics", icon: BarChart3 }, { href: "/vendor/reviews", label: "Reviews", icon: Star }, { href: "/vendor/settings", label: "Settings", icon: Settings }],
  ],
  mobileBar: [home, bookings, services, messages],
  app: {
    tabs: [home, bookings, messages, { href: "/vendor/account", label: "Account", icon: CircleUserRound }],
    action: { href: "/vendor/jobs", label: "Customer needs", short: "Find Work", icon: BriefcaseBusiness },
  },
};

/** The Account tab of the app. */
export function VendorAccount() {
  return <AppAccount config={config} />;
}

export function VendorShell({ children }: { children: React.ReactNode }) {
  return <PortalShell config={config}>{children}</PortalShell>;
}
