"use client";

import Link from "next/link";
import { ChevronRight, Globe, LogOut } from "lucide-react";
import { Avatar, Count, type PortalConfig } from "@/components/portal-shell";
import { useNotices } from "@/lib/notifications";
import { signOutTo, useSession } from "@/lib/session";

/**
 * The app's Account tab: who is signed in and every page of the portal as a list, as in a phone app.
 * On laptops the sidebar already lists the pages, so this screen is mainly for phones.
 */
export function AppAccount({ config }: { config: PortalConfig }) {
  const { session } = useSession();
  const { notices } = useNotices();
  const name = session?.name ?? config.fallbackName;
  const tabs = new Set(config.app?.tabs.map((t) => t.href));
  // The tabs are one tap away already; the list holds everything else.
  const groups = config.groups.map((g) => g.filter((i) => !tabs.has(i.href) && i.href !== config.home)).filter((g) => g.length);

  return (
    <div className="mx-auto max-w-[560px] space-y-4">
      <Link href={config.profileHref} className="flex items-center gap-3.5 rounded-2xl bg-forest p-4 text-white shadow-[0_14px_30px_-18px_rgba(14,59,36,0.9)] active:opacity-95">
        <Avatar name={name} photo={session?.photo} className="size-14 text-[18px] ring-white/25" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[18px] font-extrabold tracking-tight">{name}</span>
          <span className="block truncate text-[13px] text-white/80">{session?.email}</span>
          <span className="mt-1 inline-block text-[13px] font-bold text-[#86efac]">View and edit profile</span>
        </span>
        <ChevronRight className="size-5 text-white/70" />
      </Link>

      {groups.map((g, n) => (
        <ul key={n} className="overflow-hidden rounded-2xl border border-line bg-white">
          {g.map(({ href, label, icon: Icon }) => {
            const unread = href.endsWith("/messages") ? (notices?.unreadMessages ?? 0) : 0;
            return (
              <li key={href} className="border-b border-line last:border-b-0">
                <Link href={href} className="flex h-[58px] items-center gap-3.5 px-4 transition active:bg-mint">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-mint text-primary">
                    <Icon className="size-[18px]" />
                  </span>
                  <span className="flex-1 text-[15px] font-semibold text-ink">{label}</span>
                  {unread > 0 && <Count n={unread} />}
                  <ChevronRight className="size-5 text-ink/35" />
                </Link>
              </li>
            );
          })}
        </ul>
      ))}

      <ul className="overflow-hidden rounded-2xl border border-line bg-white">
        <li className="border-b border-line">
          <Link href="/" className="flex h-[58px] items-center gap-3.5 px-4 transition active:bg-mint">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gray-100 text-ink/75">
              <Globe className="size-[18px]" />
            </span>
            <span className="flex-1 text-[15px] font-semibold text-ink">KaamSet website</span>
            <ChevronRight className="size-5 text-ink/35" />
          </Link>
        </li>
        <li>
          <button type="button" onClick={() => signOutTo("/")} className="flex h-[58px] w-full items-center gap-3.5 px-4 text-left transition active:bg-red-50">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-red-50 text-red-600">
              <LogOut className="size-[18px]" />
            </span>
            <span className="flex-1 text-[15px] font-semibold text-red-600">Sign out</span>
          </button>
        </li>
      </ul>
      <p className="pb-2 text-center text-[12px] text-ink/50">KaamSet · Trusted local professionals</p>
    </div>
  );
}
