import type { Metadata } from "next";
import Link from "next/link";
import { Clock, HandCoins, MessageCircle, Search, ShieldCheck, SquarePen } from "lucide-react";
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
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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
        <aside className={cn(portalCard, "p-4")}>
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

      {/* Popular services */}
      <section>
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
