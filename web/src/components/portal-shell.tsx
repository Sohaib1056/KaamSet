"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Globe, LogOut, Menu, X, type LucideIcon } from "lucide-react";
import { LogoMark } from "@/components/logo";
import { NoticeBell } from "@/components/notice-bell";
import { useNotices } from "@/lib/notifications";
import { cn } from "@/lib/utils";
import { signOutTo, useSession } from "@/lib/session";

export type PortalLink = { href: string; label: string; short?: string; icon: LucideIcon };

export type PortalConfig = {
  label: string;
  home: string;
  profileHref: string;
  groups: PortalLink[][];
  mobileBar: PortalLink[];
  /** Sidebar background class. */
  tone: string;
  fallbackName: string;
};

const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("") || "K";

/** Portal frame shared by the vendor and admin portals: green sidebar, white page, top bar, and a bottom bar on phones. */
export function PortalShell({ config, children }: { config: PortalConfig; children: React.ReactNode }) {
  const { label, home, profileHref, groups, mobileBar, tone, fallbackName } = config;
  const { notices, read } = useNotices();
  const unreadChats = notices?.unreadMessages ?? 0;
  const badge = (href: string) => (href.endsWith("/messages") ? unreadChats : 0);
  const path = usePathname();
  const { session } = useSession();
  const [open, setOpen] = useState(false);
  /** The photo that failed to load, so initials show instead of a broken image. */
  const [brokenPhoto, setBrokenPhoto] = useState<string | null>(null);
  const isOn = (href: string) => path === href || (href !== home && path.startsWith(href + "/"));
  const all = groups.flat();
  const title = [...all].sort((x, y) => y.href.length - x.href.length).find((i) => isOn(i.href))?.label ?? label;
  const name = session?.name ?? fallbackName;

  const nav = (
    <div className="flex h-full flex-col">
      <Link href={home} className="flex items-center gap-2 px-3 pt-1" onClick={() => setOpen(false)}>
        <LogoMark className="h-7" />
        <span className="text-[19px] font-extrabold tracking-tight text-white">KaamSet</span>
      </Link>
      <p className="px-3 pb-1.5 pt-5 text-[11px] font-bold uppercase tracking-[0.14em] text-white/60">{label}</p>

      <nav aria-label={label} className="space-y-0.5">
        {groups.map((g, n) => (
          <div key={n} className="space-y-0.5">
            {n > 0 && <div className="mx-3 my-2.5 h-px bg-white/12" />}
            {g.map((i) => (
              <NavItem key={i.href} {...i} on={isOn(i.href)} badge={badge(i.href)} onClick={() => setOpen(false)} />
            ))}
          </div>
        ))}
      </nav>

      <div className="mt-auto space-y-0.5 border-t border-white/10 pt-3">
        <Link href="/" className="flex h-9 items-center gap-2.5 rounded-lg px-3 text-[14px] font-semibold text-white/85 transition hover:bg-white/8 hover:text-white">
          <Globe className="size-4" /> Back to Website
        </Link>
        <button
          type="button"
          onClick={() => signOutTo("/")}
          className="flex h-9 w-full items-center gap-2.5 rounded-lg px-3 text-[14px] font-semibold text-white/85 transition hover:bg-white/8 hover:text-white"
        >
          <LogOut className="size-4" /> Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-white lg:grid lg:grid-cols-[232px_1fr]">
      {/* Sidebar on laptops */}
      <aside className={cn("hidden lg:block", tone)}>
        <div className="sticky top-0 h-dvh overflow-y-auto overscroll-contain px-3 py-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">{nav}</div>
      </aside>

      {/* Slide-in menu on phones and tablets */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-ink/50" onClick={() => setOpen(false)} />
          <aside className={cn("relative h-full w-[260px] max-w-[85vw] overflow-y-auto px-3 py-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden", tone)}>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="absolute right-3 top-3 grid size-10 place-items-center rounded-xl text-white/80 hover:bg-white/10">
              <X className="size-5" />
            </button>
            {nav}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b-2 border-line bg-white/95 px-4 backdrop-blur md:px-6">
          <button type="button" onClick={() => setOpen(true)} aria-label="Open menu" className="grid size-9 place-items-center rounded-lg border border-line text-ink lg:hidden">
            <Menu className="size-5" />
          </button>
          <h1 className="text-[19px] font-extrabold tracking-tight text-ink">{title}</h1>
          <div className="flex-1" />
          <NoticeBell notices={notices} onRead={read} />
          <Link href={profileHref} className="flex items-center gap-2.5 rounded-full py-1 pl-1 pr-1 transition hover:bg-mint md:pr-3">
            {session?.photo && session.photo !== brokenPhoto ? (
              // eslint-disable-next-line @next/next/no-img-element -- a small avatar from the photo store
              <img src={session.photo} alt="" onError={() => setBrokenPhoto(session.photo ?? null)} className="size-8 rounded-full object-cover ring-2 ring-mint" />
            ) : (
              <span className="grid size-8 place-items-center rounded-full bg-primary text-[12px] font-bold text-white">{initials(name)}</span>
            )}
            <span className="hidden text-[14px] font-semibold text-ink md:block">{name}</span>
          </Link>
        </header>

        <main className="flex-1 bg-white px-4 pb-28 pt-5 md:px-6 lg:pb-8">{children}</main>
      </div>

      {/* Bottom bar on phones */}
      <nav aria-label="Quick" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
        <ul className="grid grid-cols-5">
          {mobileBar.map(({ href, label: text, short, icon: Icon }) => (
            <li key={href}>
              <Link href={href} className={cn("flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold", isOn(href) ? "text-primary" : "text-muted")}>
                <span className={cn("relative grid h-7 w-12 place-items-center rounded-full", isOn(href) && "bg-mint")}>
                  <Icon className="size-5" />
                  {badge(href) > 0 && <Count n={badge(href)} className="absolute -top-1 right-1.5" />}
                </span>
                {short ?? text}
              </Link>
            </li>
          ))}
          <li>
            <button type="button" onClick={() => setOpen(true)} className="flex h-16 w-full flex-col items-center justify-center gap-1 text-[11px] font-semibold text-muted">
              <span className="grid h-7 w-12 place-items-center rounded-full">
                <Menu className="size-5" />
              </span>
              More
            </button>
          </li>
        </ul>
      </nav>
    </div>
  );
}

/** A small red count, e.g. unread chats. */
function Count({ n, className }: { n: number; className?: string }) {
  return (
    <span aria-label={`${n} unread`} className={cn("grid min-w-[18px] place-items-center rounded-full bg-red-600 px-1 text-[10px] font-bold leading-[18px] text-white", className)}>
      {n > 99 ? "99+" : n}
    </span>
  );
}

function NavItem({ href, label, icon: Icon, on, badge, onClick }: { href: string; label: string; icon: LucideIcon; on: boolean; badge: number; onClick: () => void }) {
  return (
    <Link
      href={href}
      onClick={onClick}
      aria-current={on ? "page" : undefined}
      className={cn(
        "flex h-10 items-center gap-2.5 rounded-lg px-3 text-[15px] font-semibold transition",
        on ? "bg-primary font-semibold text-white shadow-[0_8px_18px_-10px_rgba(0,0,0,0.6)]" : "text-white/90 hover:bg-white/10 hover:text-white",
      )}
    >
      <Icon className="size-[17px]" /> {label}
      {badge > 0 && <Count n={badge} className="ml-auto" />}
    </Link>
  );
}
