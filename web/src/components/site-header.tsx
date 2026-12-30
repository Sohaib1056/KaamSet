"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  ClipboardList,
  Mail,
  Menu,
  Search,
  Sparkles,
  Store,
  Wrench,
  LayoutGrid,
  X,
} from "lucide-react";
import { Logo } from "./logo";
import { CategoryIcon } from "./category-icon";
import type { Category } from "@/lib/data";
import { cn } from "@/lib/utils";
import { portalHome, signOut, useSession } from "@/lib/session";

const links = [
  { href: "/vendors", label: "Find Professionals" },
  { href: "/post-job", label: "Post Your Need" },
  { href: "/how-it-works", label: "How It Works" },
  { href: "/become-vendor", label: "Become a Vendor" },
];

const mobileLinks = [
  { href: "/vendors", label: "Find Professionals", icon: Search },
  { href: "/post-job", label: "Post Your Need", icon: ClipboardList },
  { href: "/how-it-works", label: "How It Works", icon: CircleHelp },
  { href: "/become-vendor", label: "Become a Vendor", icon: Store },
  { href: "/contact", label: "Contact Us", icon: Mail },
];

/** How the Services menu groups categories; the categories themselves come from the API. */
const menuGroups = [
  {
    title: "Home Repair",
    icon: Wrench,
    slugs: ["plumbing", "electrical", "ac-repair", "carpentry", "painting"],
  },
  {
    title: "Care and Travel",
    icon: Sparkles,
    slugs: ["cleaning", "beauty", "mechanic", "transport"],
  },
  {
    title: "Learning and Work",
    icon: LayoutGrid,
    slugs: ["it-digital", "tutor", "events", "professional"],
  },
];

export function SiteHeader({ categories }: { categories: Category[] }) {
  const serviceGroups = menuGroups.map((g) => ({
    ...g,
    items: g.slugs.map((slug) => categories.find((c) => c.slug === slug)).filter((c): c is Category => Boolean(c)),
  }));
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Lock page scroll while the mobile menu is open.
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) =>
      e.key === "Escape" && (setMenu(false), setOpen(false));
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Close the services menu when clicking anywhere outside the header.
  useEffect(() => {
    if (!menu) return;
    const onDown = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest("header")) setMenu(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [menu]);

  // Small delay so the mouse can travel from the button into the panel.
  const showMenu = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setMenu(true);
  };
  const hideMenu = () => {
    closeTimer.current = setTimeout(() => setMenu(false), 120);
  };

  const { session } = useSession();
  /** A photo that failed to load, so the first letter shows instead of a broken image. */
  const [brokenPhoto, setBrokenPhoto] = useState<string | null>(null);
  const portal = session ? portalHome(session.role) : "/dashboard";

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(href + "/");
  const navItem =
    "inline-flex h-10 items-center gap-1 whitespace-nowrap rounded-full px-3 text-[14px] font-semibold text-ink transition-colors hover:bg-white hover:text-primary xl:px-4 xl:text-[15px]";

  return (
    <>
      {/* Phones use the app bar (PublicAppBar) instead. */}
      <header className="sticky top-0 z-40 px-3 pt-3 max-md:hidden md:px-5 md:pt-4">
        {/* Floating pill bar */}
        <div
          className={cn(
            "relative mx-auto flex h-14 max-w-[1280px] items-center justify-between gap-4 rounded-full border bg-white/90 pl-4 pr-2 backdrop-blur-md transition-all duration-300 md:h-[68px] md:pl-6 md:pr-2.5",
            scrolled || menu
              ? "border-line shadow-[0_14px_40px_-18px_rgba(17,43,32,0.35)]"
              : "border-line/80 shadow-[0_6px_24px_-14px_rgba(17,43,32,0.22)]",
          )}
        >
          <Logo />

          <nav
            className="hidden items-center gap-1 rounded-full border border-line/70 bg-[#eef3f0] p-1 lg:flex"
            aria-label="Main"
          >
            <Link
              href="/services"
              onClick={() => setMenu(false)}
              onMouseEnter={showMenu}
              onMouseLeave={hideMenu}
              className={cn(
                navItem,
                (menu || isActive("/services")) &&
                  "bg-white text-primary shadow-sm",
              )}
              aria-expanded={menu}
              aria-controls="services-menu"
            >
              Services{" "}
              <ChevronDown
                className={cn(
                  "size-4 text-ink/70 transition-transform duration-200",
                  menu && "rotate-180",
                )}
              />
            </Link>
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                aria-current={isActive(l.href) ? "page" : undefined}
                className={cn(
                  navItem,
                  isActive(l.href) && "bg-white text-primary shadow-sm",
                )}
              >
                {l.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {session ? (
              <>
                <button
                  onClick={signOut}
                  className="hidden h-11 items-center whitespace-nowrap rounded-full px-3 text-[15px] font-semibold text-ink transition-colors hover:bg-ink/5 sm:inline-flex xl:px-4"
                >
                  Sign Out
                </button>
                <Link
                  href={portal}
                  className="hidden h-11 items-center gap-2 rounded-full bg-primary pl-2 pr-4 text-[15px] font-semibold text-white shadow-[0_6px_16px_-6px_rgba(21,128,61,0.6)] transition hover:bg-primary-hover sm:inline-flex md:h-12"
                >
                  {session.photo && session.photo !== brokenPhoto ? (
                    // eslint-disable-next-line @next/next/no-img-element -- a small avatar from the photo store
                    <img src={session.photo} alt="" onError={() => setBrokenPhoto(session.photo ?? null)} className="size-8 rounded-full object-cover ring-2 ring-white/40" />
                  ) : (
                    <span className="grid size-8 place-items-center rounded-full bg-white/20 text-sm font-bold">
                      {session.name.trim().charAt(0).toUpperCase() || "K"}
                    </span>
                  )}
                  My Portal
                </Link>
              </>
            ) : (
              <>
            <Link
              href="/login"
              className="hidden h-11 items-center whitespace-nowrap rounded-full px-3 text-[15px] font-semibold text-ink transition-colors hover:bg-ink/5 sm:inline-flex xl:px-4"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="hidden h-11 items-center gap-1.5 whitespace-nowrap rounded-full bg-primary pl-5 md:h-12 pr-4 text-[15px] font-semibold text-white shadow-[0_6px_16px_-6px_rgba(21,128,61,0.6)] transition hover:bg-primary-hover sm:inline-flex"
            >
              Get Started <ChevronRight className="size-4" />
            </Link>
              </>
            )}
            <button
              className="grid size-11 place-items-center rounded-full text-ink transition-colors hover:bg-ink/5 lg:hidden"
              onClick={() => setOpen((o) => !o)}
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
            >
              {open ? <X className="size-6" /> : <Menu className="size-6" />}
            </button>
          </div>
        </div>

        {/* Services mega menu: one brand style, three balanced columns */}
        {menu && (
          <div
            id="services-menu"
            onMouseEnter={showMenu}
            onMouseLeave={hideMenu}
            className="absolute inset-x-3 top-full mx-auto hidden max-w-[1280px] pt-3 md:inset-x-5 lg:block"
          >
            <div className="grid grid-cols-3 divide-x divide-line rounded-[28px] border border-line bg-white px-3 py-6 shadow-[0_30px_70px_-30px_rgba(17,43,32,0.4)]">
              {serviceGroups.map((g) => (
                <div key={g.title} className="px-5">
                  <div className="mb-3 flex items-center gap-2.5 px-2.5">
                    <span className="grid size-8 place-items-center rounded-lg bg-primary text-white">
                      <g.icon className="size-4" />
                    </span>
                    <span className="text-[15px] font-bold text-ink">
                      {g.title}
                    </span>
                  </div>
                  <ul className="space-y-1">
                    {g.items.map((c) => (
                      <li key={c.slug}>
                        <Link
                          href={`/vendors?category=${c.slug}`}
                          onClick={() => setMenu(false)}
                          className="group flex items-center gap-3 rounded-xl px-2.5 py-2 transition-colors hover:bg-mint"
                        >
                          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-mint text-primary transition-colors group-hover:bg-primary group-hover:text-white">
                            <CategoryIcon
                              name={c.icon}
                              className="size-[18px]"
                            />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-[15px] font-semibold leading-5 text-ink">
                              {c.name}
                            </span>
                            <span className="block text-[12.5px] leading-5 text-muted">
                              {c.vendors}+ professionals
                            </span>
                          </span>
                          <ArrowRight className="size-4 -translate-x-1 text-primary opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* Outside the header: its backdrop blur would trap a fixed panel inside it */}
      {open && (
        <div className="fixed inset-x-3 bottom-3 top-[76px] z-50 overflow-y-auto rounded-[28px] border border-line bg-white shadow-[0_30px_70px_-30px_rgba(17,43,32,0.4)] md:inset-x-5 md:top-[96px] lg:hidden">
          <div className="container-page py-5">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">
                Services
              </p>
              <Link
                href="/services"
                onClick={() => setOpen(false)}
                className="text-sm font-semibold text-primary"
              >
                View All
              </Link>
            </div>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {categories.map((c) => (
                <Link
                  key={c.slug}
                  href={`/vendors?category=${c.slug}`}
                  onClick={() => setOpen(false)}
                  className="flex flex-col items-center gap-2 rounded-xl border border-line px-2 py-3 text-center transition-colors hover:bg-mint"
                >
                  <span className="grid size-10 place-items-center rounded-lg bg-mint text-primary">
                    <CategoryIcon name={c.icon} className="size-5" />
                  </span>
                  <span className="text-[13px] font-semibold leading-4 text-ink">
                    {c.name}
                  </span>
                </Link>
              ))}
            </div>

            <nav
              className="mt-6 flex flex-col border-t border-line pt-3"
              aria-label="Mobile"
            >
              {mobileLinks.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "flex h-14 items-center gap-4 rounded-xl px-2 text-base font-medium text-ink transition-colors hover:bg-mint",
                    isActive(l.href) && "text-primary",
                  )}
                >
                  <l.icon className="size-5 text-primary" />
                  <span className="flex-1">{l.label}</span>
                  <ChevronRight className="size-5 text-ink/30" />
                </Link>
              ))}
            </nav>

            {session ? (
              <div className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-5">
                <button
                  onClick={() => {
                    signOut();
                    setOpen(false);
                  }}
                  className="inline-flex h-12 items-center justify-center rounded-full border-2 border-primary/70 text-[15px] font-semibold text-primary"
                >
                  Sign Out
                </button>
                <Link
                  href={portal}
                  onClick={() => setOpen(false)}
                  className="inline-flex h-12 items-center justify-center rounded-full bg-primary text-[15px] font-semibold text-white"
                >
                  My Portal
                </Link>
              </div>
            ) : (
            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-5">
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                className="inline-flex h-12 items-center justify-center rounded-full border-2 border-primary/70 text-[15px] font-semibold text-primary"
              >
                Sign In
              </Link>
              <Link
                href="/register"
                onClick={() => setOpen(false)}
                className="inline-flex h-12 items-center justify-center rounded-full bg-primary text-[15px] font-semibold text-white"
              >
                Get Started
              </Link>
            </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
