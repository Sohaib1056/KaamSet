"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardList, House, MessageCircle, Search, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { portalHome, useSession } from "@/lib/session";

const items = [
  { href: "/", label: "Home", icon: House },
  { href: "/vendors", label: "Search", icon: Search },
  { href: "/dashboard", label: "My jobs", icon: ClipboardList },
  { href: "/messages", label: "Chat", icon: MessageCircle },
  { href: "/login", label: "Profile", icon: User },
];

/** Phone-only bottom navigation, matching the KaamSet app layout. */
export function BottomNav() {
  const pathname = usePathname();
  const { session } = useSession();
  const list = items.map((i) => (i.label === "Profile" && session ? { ...i, href: portalHome(session.role) } : i));
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden" aria-label="Quick">
      <ul className="grid grid-cols-5">
        {list.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <li key={label}>
              <Link href={href} className={cn("flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium", active ? "text-primary" : "text-muted")}>
                <span className={cn("grid h-7 w-12 place-items-center rounded-full", active && "bg-mint")}>
                  <Icon className="size-5" aria-hidden />
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
