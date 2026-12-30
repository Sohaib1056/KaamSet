"use client";

import { usePathname } from "next/navigation";
import { CircleUserRound, House, MessageCircle, Plus, Search } from "lucide-react";
import { AppTabs } from "@/components/portal-shell";
import { useNotices } from "@/lib/notifications";
import { useSession, type Role } from "@/lib/session";

const accountOf: Record<Role, string> = { customer: "/dashboard/account", vendor: "/vendor/account", admin: "/admin" };

/** Phone-only tabs on the public pages, the same as inside the app: Home, Search, Post Need, Chat, Account. */
export function BottomNav() {
  const path = usePathname();
  const { session } = useSession();
  const { notices } = useNotices();
  const unread = notices?.unreadMessages ?? 0;
  const tabs: Parameters<typeof AppTabs>[0]["tabs"] = [
    { href: "/", label: "Home", icon: House },
    { href: "/vendors", label: "Search", icon: Search },
    { href: "/messages", label: "Chat", icon: MessageCircle },
    // Visitors get the welcome screen (sign in, create an account, help pages).
    { href: session ? accountOf[session.role] : "/app", label: "Account", icon: CircleUserRound },
  ];
  return (
    <AppTabs
      tabs={tabs}
      action={{ href: "/post-job", label: "Post your need", short: "Post Need", icon: Plus }}
      isOn={(href) => (href === "/" ? path === "/" : path === href || path.startsWith(href + "/"))}
      badge={(href) => (href === "/messages" ? unread : 0)}
      hideFrom="md:hidden"
    />
  );
}
