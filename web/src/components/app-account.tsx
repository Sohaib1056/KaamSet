"use client";

import Link from "next/link";
import { ChevronRight, CircleHelp, FileText, Globe, LogOut, Mail, ShieldCheck, UserRoundPen } from "lucide-react";
import { Avatar, Count, type PortalConfig } from "@/components/portal-shell";
import { useNotices } from "@/lib/notifications";
import { signOutTo, useSession } from "@/lib/session";

/** The website's footer links: phones have no footer. */
const help = [
  { href: "/", label: "KaamSet website", icon: Globe },
  { href: "/faq", label: "Help and FAQ", icon: CircleHelp },
  { href: "/contact", label: "Contact us", icon: Mail },
  { href: "/privacy", label: "Privacy policy", icon: ShieldCheck },
  { href: "/terms", label: "Terms of use", icon: FileText },
];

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
      {/* Profile, as the top of an app's account screen */}
      <section className="relative -mx-4 -mt-4 overflow-hidden rounded-b-[30px] bg-forest px-4 pb-6 pt-6 text-center text-white md:-mx-6">
        <div className="pointer-events-none absolute -right-16 -top-20 size-56 rounded-full bg-brand/20 blur-3xl" aria-hidden />
        <div className="relative flex justify-center">
          <Avatar name={name} photo={session?.photo} className="size-20 text-[24px] ring-4 ring-white/20" />
        </div>
        <p className="relative mt-3 truncate text-[20px] font-extrabold tracking-tight">{name}</p>
        <p className="relative truncate text-[13px] text-white/75">{session?.email}</p>
        <Link href={config.profileHref} className="relative mt-3 inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-4 text-[13px] font-bold text-forest active:bg-mint">
          <UserRoundPen className="size-4" /> Edit profile
        </Link>
      </section>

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

      <p className="px-1 pt-1 text-[12px] font-bold uppercase tracking-[0.1em] text-ink/50">Help and info</p>
      <ul className="overflow-hidden rounded-2xl border border-line bg-white">
        {help.map(({ href, label, icon: Icon }) => (
          <li key={href} className="border-b border-line last:border-b-0">
            <Link href={href} className="flex h-[54px] items-center gap-3.5 px-4 transition active:bg-mint">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gray-100 text-ink/75">
                <Icon className="size-[18px]" />
              </span>
              <span className="flex-1 text-[15px] font-semibold text-ink">{label}</span>
              <ChevronRight className="size-5 text-ink/35" />
            </Link>
          </li>
        ))}
      </ul>

      <ul className="overflow-hidden rounded-2xl border border-line bg-white">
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
