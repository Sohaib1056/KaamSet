import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Clock, HandCoins, LayoutGrid, MessageCircle, Search, ShieldCheck, SquarePen } from "lucide-react";
import { CategoryIcon } from "@/components/category-icon";
import { portalCard, primaryBtn, outlineBtn } from "@/components/portal-ui";
import { listCategories } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import { Greeting } from "./greeting";
import { HomeOverview } from "./home-overview";
import { NearHome } from "./near-home";

/** Signed-in only: the sign-in check runs in the browser, so Next cannot prerender this page to validate it. */
export const instant = false;

export const metadata: Metadata = { title: "My KaamSet" };

export default async function CustomerHome() {
  const categories = await listCategories();
  return (
    <div className="mx-auto max-w-[1180px] space-y-4">
      {/* Phones: the app home, a greeting, search and the services as big icons */}
      <section className="-mx-4 -mt-4 space-y-4 rounded-b-[28px] bg-forest px-4 pb-5 pt-4 text-white md:-mx-6 md:px-6 lg:hidden">
        <div>
          <Greeting className="text-[24px] text-white" />
          <p className="text-[14px] text-white/80">What do you need done today?</p>
        </div>
        <Link href="/vendors" className="flex h-[52px] items-center gap-3 rounded-2xl bg-white px-4 text-[15px] text-ink/60 shadow-[0_10px_24px_-14px_rgba(0,0,0,0.6)] active:scale-[0.99]">
          <Search className="size-5 text-primary" /> Search plumber, electrician, AC...
        </Link>
      </section>

      <section className="lg:hidden">
        <div className="mb-2.5 flex items-center justify-between">
          <h3 className="text-[17px] font-extrabold tracking-tight text-ink">Services</h3>
          <Link href="/vendors" className="flex items-center text-[14px] font-bold text-primary">See all <ChevronRight className="size-4" /></Link>
        </div>
        <div className="grid grid-cols-4 gap-x-2 gap-y-3 rounded-2xl border border-line bg-white p-3 sm:grid-cols-6">
          {categories.slice(0, 7).map((c) => (
            <Link key={c.slug} href={`/vendors?category=${c.slug}`} className="flex flex-col items-center gap-1.5 text-center active:opacity-70">
              <span className="grid size-[52px] place-items-center rounded-2xl bg-mint text-primary"><CategoryIcon name={c.icon} className="size-6" /></span>
              <span className="line-clamp-2 text-[12px] font-semibold leading-tight text-ink">{c.name}</span>
            </Link>
          ))}
          <Link href="/vendors" className="flex flex-col items-center gap-1.5 text-center active:opacity-70">
            <span className="grid size-[52px] place-items-center rounded-2xl bg-gray-100 text-ink/70"><LayoutGrid className="size-6" /></span>
            <span className="text-[12px] font-semibold leading-tight text-ink">All</span>
          </Link>
        </div>
      </section>

      <Link href="/dashboard/post-job" className="flex items-center gap-3 rounded-2xl border-2 border-dashed border-primary/40 bg-mint p-3.5 active:opacity-90 lg:hidden">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary text-white"><SquarePen className="size-5" /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-bold text-ink">Not sure who to call?</span>
          <span className="block text-[13px] text-ink/75">Post your need and professionals send you offers.</span>
        </span>
        <ChevronRight className="size-5 text-primary" />
      </Link>

      <div className="hidden flex-col gap-3 sm:flex-row sm:items-center sm:justify-between lg:flex">
        <div>
          <Greeting />
          <p className="text-[14px] text-ink/80">Book trusted professionals near you and keep track of every job here.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/dashboard/post-job" className={outlineBtn}><SquarePen className="size-4" /> Post Your Need</Link>
          <Link href="/vendors" className={primaryBtn}><Search className="size-4" /> Find a Professional</Link>
        </div>
      </div>

      <HomeOverview>
        {/* How it works */}
        <aside className={cn(portalCard, "hidden p-4 lg:block")}>
          <h3 className="text-[18px] font-extrabold tracking-tight text-ink">How KaamSet Works</h3>
          <ul className="mt-3 space-y-3">
            {[
              { icon: Search, title: "Book or Post Your Need", text: "Choose a professional, or post what you need and get a professional." },
              { icon: MessageCircle, title: "Agree the Price", text: "The professional checks the work and tells you the price first." },
              { icon: HandCoins, title: "Pay in Cash", text: "Pay the professional directly after the work is done." },
              { icon: ShieldCheck, title: "We Check Professionals", text: "Look for the badges on their profile." },
            ].map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-mint text-primary"><Icon className="size-[18px]" /></span>
                <span>
                  <span className="block text-[15px] font-bold text-ink">{title}</span>
                  <span className="block text-[13px] text-ink/80">{text}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-4 flex items-center gap-2 rounded-lg bg-gray-50 p-3 text-[13px] text-ink/80">
            <Clock className="size-4 shrink-0 text-primary" /> Most professionals reply within an hour.
          </p>
        </aside>
      </HomeOverview>

      <NearHome />

      {/* Popular services (phones have them at the top) */}
      <section className="hidden lg:block">
        <h3 className="mb-3 text-[18px] font-extrabold tracking-tight text-ink">Book a Service</h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
          {categories.slice(0, 6).map((c) => (
            <Link key={c.slug} href={`/vendors?category=${c.slug}`} className={cn(portalCard, "flex flex-col items-center gap-2 p-3 text-center transition hover:border-primary/50")}>
              <span className="grid size-10 place-items-center rounded-xl bg-mint text-primary"><CategoryIcon name={c.icon} className="size-5" /></span>
              <span className="text-[14px] font-bold text-ink">{c.name}</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
