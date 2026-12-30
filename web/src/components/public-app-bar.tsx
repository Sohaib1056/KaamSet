"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { LogoMark } from "@/components/logo";
import { Avatar } from "@/components/portal-shell";
import { portalHome, useSession } from "@/lib/session";

/** Page names for the app bar, the most specific first. */
const titles: [string, string][] = [
  ["/vendors/compare", "Compare"],
  ["/vendors/", "Professional"],
  ["/vendors", "Find Professionals"],
  ["/services", "Services"],
  ["/post-job", "Post Your Need"],
  ["/how-it-works", "How It Works"],
  ["/become-vendor", "Become a Vendor"],
  ["/vendor-guidelines", "Vendor Guidelines"],
  ["/contact", "Contact Us"],
  ["/about", "About KaamSet"],
  ["/faq", "Help and FAQ"],
  ["/privacy", "Privacy Policy"],
  ["/terms", "Terms of Use"],
  ["/login", "Sign In"],
  ["/register", "Create Account"],
  ["/forgot-password", "Reset Password"],
];

/**
 * The public pages' top bar on phones, as in an app: the logo on the home page, a back arrow and the
 * page name everywhere else. Tablets and laptops keep the website header.
 */
export function PublicAppBar() {
  const path = usePathname();
  const router = useRouter();
  const { session } = useSession();
  if (path === "/app") return null; // the welcome screen has its own top

  const home = path === "/";
  const title = titles.find(([p]) => path === p || path.startsWith(p.endsWith("/") ? p : p + "/"))?.[0];
  const name = titles.find(([p]) => p === title)?.[1] ?? "KaamSet";
  const back = () => (window.history.length > 1 ? router.back() : router.push("/"));

  return (
    <header className="sticky top-0 z-40 flex h-[60px] items-center gap-2 border-b border-line bg-white/95 px-3 pt-[env(safe-area-inset-top)] backdrop-blur md:hidden">
      {home ? (
        <Link href="/" className="flex items-center gap-2" aria-label="KaamSet home">
          <LogoMark className="h-8" />
          <span className="text-[20px] font-extrabold tracking-tight text-ink">KaamSet</span>
        </Link>
      ) : (
        <>
          <button type="button" onClick={back} aria-label="Back" className="grid size-10 shrink-0 place-items-center rounded-full text-ink active:bg-mint">
            <ArrowLeft className="size-[22px]" />
          </button>
          <h1 className="truncate text-[18px] font-extrabold tracking-tight text-ink">{name}</h1>
        </>
      )}
      <div className="flex-1" />
      {session ? (
        <Link href={portalHome(session.role)} aria-label="My account" className="rounded-full p-0.5 active:bg-mint">
          <Avatar name={session.name} photo={session.photo} />
        </Link>
      ) : (
        home && (
          <Link href="/login" className="inline-flex h-9 items-center rounded-full bg-primary px-4 text-[14px] font-bold text-white active:bg-primary-hover">
            Sign In
          </Link>
        )
      )}
    </header>
  );
}
