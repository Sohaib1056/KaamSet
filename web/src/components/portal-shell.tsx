"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, Globe, LogOut, Menu, X, type LucideIcon } from "lucide-react";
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
  /**
   * Customer and vendor portals: on phones and tablets they look like an app, with four tabs around a
   * round centre action and an Account screen in place of the slide-in menu. The admin portal leaves it out.
   */
  app?: { tabs: [PortalLink, PortalLink, PortalLink, PortalLink]; action: PortalLink };
};

export const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("") || "K";

/** Is `href` the page at `path`, or a page inside it? The portal home only matches itself. */
const onPage = (path: string, href: string, home: string) => path === href || (href !== home && path.startsWith(href + "/"));

/** Titles for pages inside a section that the menu does not list, for the phone app bar. */
const subTitles: [RegExp, string, ((path: string) => string)?][] = [
  // Back goes to the professional's profile they came from.
  [/\/book\/[^/]+$/, "Book a Visit", (p) => p.replace(/^.*\/book\//, "/vendors/")],
  [/\/quote\/[^/]+$/, "Ask for a Quote", (p) => p.replace(/^.*\/quote\//, "/vendors/")],
  [/\/(bookings|requests)\/[^/]+$/, "Booking Details"],
  [/^\/dashboard\/jobs\/[^/]+$/, "Your Need"],
  [/\/services\/new$/, "Add Service"],
  [/\/services\/[^/]+$/, "Edit Service"],
];

/** Portal frame shared by the customer, vendor and admin portals: green sidebar on laptops; on phones an app frame or a bottom bar. */
export function PortalShell({ config, children }: { config: PortalConfig; children: React.ReactNode }) {
  const { label, home, profileHref, groups, mobileBar, tone, fallbackName, app } = config;
  const { notices, read } = useNotices();
  const unreadChats = notices?.unreadMessages ?? 0;
  const badge = (href: string) => (href.endsWith("/messages") ? unreadChats : href === "/vendor/requests" ? (notices?.newRequests ?? 0) : 0);
  const path = usePathname();
  const { session } = useSession();
  const [open, setOpen] = useState(false);
  const isOn = (href: string) => onPage(path, href, home);
  // The longest link that matches names the page, and the next one up is where "back" goes.
  const all = [...groups.flat(), ...(app ? [...app.tabs, app.action] : [])].sort((x, y) => y.href.length - x.href.length);
  const current = all.find((i) => isOn(i.href));
  const sub = subTitles.find(([re]) => re.test(path));
  const title = sub?.[1] ?? current?.label ?? label;
  const parent = sub?.[2]?.(path) ?? (current && current.href !== path ? current.href : all.find((i) => i.href !== path && onPage(path, i.href, home) && i.href !== home)?.href ?? home);
  const name = session?.name ?? fallbackName;
  const atHome = path === home;
  // A tab's own screen is a top level, like in an app: no back arrow there.
  const appLink = app ? [...app.tabs, app.action].find((t) => t.href === path) : undefined;
  const atTab = !atHome && !!appLink;
  // On phones a tab's screen carries the same name as its tab.
  const appTitle = (atTab ? appLink?.label : undefined) ?? title;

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
    <div className={cn("min-h-screen lg:grid lg:grid-cols-[232px_1fr] lg:bg-white", app ? "bg-[#f5f7f6]" : "bg-white")}>
      {/* Sidebar on laptops */}
      <aside className={cn("hidden lg:block", tone)}>
        <div className="sticky top-0 h-dvh overflow-y-auto overscroll-contain px-3 py-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">{nav}</div>
      </aside>

      {/* Slide-in menu on phones and tablets (the admin portal; the app portals use their Account screen) */}
      {open && !app && (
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
        <header
          className={cn(
            "sticky top-0 z-30 flex h-14 items-center gap-3 border-b-2 border-line bg-white/95 px-4 backdrop-blur md:px-6",
            app && "max-lg:h-[calc(60px+env(safe-area-inset-top))] max-lg:gap-2 max-lg:border-0 max-lg:bg-forest max-lg:px-3 max-lg:pt-[env(safe-area-inset-top)] max-lg:text-white max-lg:backdrop-blur-none",
          )}
        >
          {app ? (
            // App bar: the logo on the home screen, the title alone on a tab, a back arrow everywhere else.
            atTab ? null : atHome ? (
              <Link href={home} className="flex items-center gap-2 lg:hidden" aria-label="KaamSet home">
                <LogoMark className="h-8" />
                <span className="text-[21px] font-extrabold tracking-tight text-white">
                  Kaam<span className="text-[#86efac]">Set</span>
                </span>
              </Link>
            ) : (
              <Link href={parent} aria-label="Back" className="grid size-10 shrink-0 place-items-center rounded-full text-white transition active:bg-white/10 lg:hidden">
                <ArrowLeft className="size-[22px]" />
              </Link>
            )
          ) : (
            <button type="button" onClick={() => setOpen(true)} aria-label="Open menu" className="grid size-9 place-items-center rounded-lg border border-line text-ink lg:hidden">
              <Menu className="size-5" />
            </button>
          )}
          <h1 className={cn("text-[19px] font-extrabold tracking-tight text-ink", app && "max-lg:truncate max-lg:text-[18px] max-lg:text-white", app && atHome && "max-lg:hidden", atTab && "max-lg:pl-1 max-lg:text-[22px]")}>
            <span className="lg:hidden">{appTitle}</span>
            <span className="max-lg:hidden">{title}</span>
          </h1>
          <div className="flex-1" />
          <NoticeBell notices={notices} onRead={read} onGreen={!!app} />
          <Link href={profileHref} className={cn("flex items-center gap-2.5 rounded-full py-1 pl-1 pr-1 transition hover:bg-mint md:pr-3", app && "max-lg:hidden")}>
            <Avatar name={name} photo={session?.photo} />
            <span className="hidden text-[14px] font-semibold text-ink md:block">{name}</span>
          </Link>
        </header>

        <main className={cn("flex-1 px-4 pt-5 md:px-6 lg:bg-white lg:pb-8", app ? "pb-32 max-lg:pt-4" : "bg-white pb-28")}>{children}</main>
      </div>

      {app ? (
        <AppTabs tabs={app.tabs} action={app.action} isOn={isOn} badge={badge} />
      ) : (
        /* Bottom bar on phones */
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
      )}
    </div>
  );
}

/** The app's tab bar: two tabs, the round centre action, two tabs. Hidden from laptops up, or from `hideFrom`. */
export function AppTabs({
  tabs,
  action,
  isOn,
  badge,
  hideFrom = "lg:hidden",
}: {
  tabs: PortalLink[];
  action: PortalLink;
  isOn: (href: string) => boolean;
  badge: (href: string) => number;
  hideFrom?: "md:hidden" | "lg:hidden";
}) {
  const { icon: ActionIcon } = action;
  return (
    <nav aria-label="App" className={cn("fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/97 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_-18px_rgba(17,43,32,0.5)] backdrop-blur", hideFrom)}>
      <ul className="mx-auto grid max-w-[560px] grid-cols-5">
        <li><AppTab link={tabs[0]!} on={isOn(tabs[0]!.href)} count={badge(tabs[0]!.href)} /></li>
        <li><AppTab link={tabs[1]!} on={isOn(tabs[1]!.href)} count={badge(tabs[1]!.href)} /></li>
        <li className="flex justify-center">
          <Link href={action.href} className="-mt-5 flex flex-col items-center gap-1 text-[11px] font-bold text-primary">
            <span
              className={cn(
                "grid size-[54px] place-items-center rounded-full bg-primary text-white ring-[5px] ring-white shadow-[0_10px_20px_-8px_rgba(21,128,61,0.8)] transition active:scale-95",
                isOn(action.href) && "bg-primary-hover",
              )}
            >
              <ActionIcon className="size-6" strokeWidth={2.4} />
            </span>
            {action.short ?? action.label}
          </Link>
        </li>
        <li><AppTab link={tabs[2]!} on={isOn(tabs[2]!.href)} count={badge(tabs[2]!.href)} /></li>
        <li><AppTab link={tabs[3]!} on={isOn(tabs[3]!.href)} count={badge(tabs[3]!.href)} /></li>
      </ul>
    </nav>
  );
}

function AppTab({ link: { href, label, short, icon: Icon }, on, count }: { link: PortalLink; on: boolean; count: number }) {
  return (
    <Link
      href={href}
      aria-current={on ? "page" : undefined}
      className={cn("flex h-[62px] flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition", on ? "text-primary" : "text-ink/55 active:text-ink")}
    >
      <span className={cn("relative grid h-8 w-14 place-items-center rounded-full transition", on && "bg-mint")}>
        <Icon className="size-[21px]" strokeWidth={on ? 2.4 : 2} />
        {count > 0 && <Count n={count} className="absolute -top-0.5 right-2" />}
      </span>
      {short ?? label}
    </Link>
  );
}

/** The signed-in person's photo, or their initials when there is none or it fails to load. */
export function Avatar({ name, photo, className }: { name: string; photo?: string | null; className?: string }) {
  /** The photo that failed to load, so initials show instead of a broken image. */
  const [broken, setBroken] = useState<string | null>(null);
  return photo && photo !== broken ? (
    // eslint-disable-next-line @next/next/no-img-element -- a small avatar from the photo store
    <img src={photo} alt="" onError={() => setBroken(photo)} className={cn("size-8 rounded-full object-cover ring-2 ring-mint", className)} />
  ) : (
    <span className={cn("grid size-8 shrink-0 place-items-center rounded-full bg-primary text-[12px] font-bold text-white", className)}>{initials(name)}</span>
  );
}

/** A small red count, e.g. unread chats. */
export function Count({ n, className }: { n: number; className?: string }) {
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
