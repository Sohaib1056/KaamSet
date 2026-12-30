import Link from "next/link";
import { BadgeCheck, CalendarCheck, ChevronRight, HandCoins, LayoutGrid, MapPin, Search, SquarePen, Star, Store } from "lucide-react";
import { CategoryIcon } from "@/components/category-icon";
import { Photo } from "@/components/photo";
import { Verified } from "@/components/ui";
import type { Category, Vendor } from "@/lib/data";
import { unsplash } from "@/lib/utils";

const steps = [
  { icon: Search, title: "Choose", text: "Pick a service" },
  { icon: CalendarCheck, title: "Book", text: "Pick a time" },
  { icon: HandCoins, title: "Pay cash", text: "After the work" },
];

/** The public home page on phones, laid out like an app home screen. Tablets and laptops show the website home. */
export function HomeMobile({ categories, vendors }: { categories: Category[]; vendors: Vendor[] }) {
  return (
    <div className="bg-[#f5f7f6] md:hidden">
      {/* Search first */}
      <section className="rounded-b-[28px] bg-forest px-4 pb-5 pt-4 text-white">
        <h1 className="text-[25px] font-extrabold leading-tight tracking-tight">Find trusted professionals</h1>
        <p className="mt-0.5 flex items-center gap-1 text-[14px] text-white/80">
          <MapPin className="size-4 text-[#86efac]" /> Gujranwala
        </p>
        <Link
          href="/vendors"
          className="mt-4 flex h-[52px] items-center gap-3 rounded-2xl bg-white px-4 text-[15px] text-ink/60 shadow-[0_10px_24px_-14px_rgba(0,0,0,0.6)] active:scale-[0.99]"
        >
          <Search className="size-5 text-primary" /> Search plumber, electrician, AC...
        </Link>
        <div className="mt-3.5 flex gap-2 text-[12px] font-semibold text-white/90">
          <span className="flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1"><BadgeCheck className="size-3.5 text-[#86efac]" /> Checked profiles</span>
          <span className="flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1"><HandCoins className="size-3.5 text-[#86efac]" /> Pay in cash</span>
        </div>
      </section>

      <div className="space-y-5 px-4 pt-4">
        {/* Services */}
        <section>
          <SectionTitle title="Services" href="/services" />
          <div className="grid grid-cols-4 gap-x-2 gap-y-3 rounded-2xl border border-line bg-white p-3">
            {categories.slice(0, 7).map((c) => (
              <Link key={c.slug} href={`/vendors?category=${c.slug}`} className="flex flex-col items-center gap-1.5 text-center active:opacity-70">
                <span className="grid size-[52px] place-items-center rounded-2xl bg-mint text-primary">
                  <CategoryIcon name={c.icon} className="size-6" />
                </span>
                <span className="line-clamp-2 text-[12px] font-semibold leading-tight text-ink">{c.name}</span>
              </Link>
            ))}
            <Link href="/services" className="flex flex-col items-center gap-1.5 text-center active:opacity-70">
              <span className="grid size-[52px] place-items-center rounded-2xl bg-gray-100 text-ink/70">
                <LayoutGrid className="size-6" />
              </span>
              <span className="text-[12px] font-semibold leading-tight text-ink">All</span>
            </Link>
          </div>
        </section>

        {/* Post a need */}
        <Link href="/post-job" className="flex items-center gap-3 rounded-2xl border-2 border-dashed border-primary/40 bg-mint p-3.5 active:opacity-90">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary text-white">
            <SquarePen className="size-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-bold text-ink">Not sure who to call?</span>
            <span className="block text-[13px] text-ink/75">Post your need and professionals send you offers.</span>
          </span>
          <ChevronRight className="size-5 text-primary" />
        </Link>

        {/* Top professionals: a row to swipe */}
        {vendors.length > 0 && (
          <section>
            <SectionTitle title="Top professionals" href="/vendors" />
            <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {vendors.slice(0, 8).map((v) => (
                <Link key={v.id} href={`/vendors/${v.id}`} className="w-[150px] shrink-0 snap-start overflow-hidden rounded-2xl border border-line bg-white active:opacity-90">
                  <span className="relative block aspect-[4/3] bg-mint">
                    <Photo src={unsplash(v.photo, 320)} alt={v.name} fill sizes="150px" className="object-cover" />
                  </span>
                  <span className="block p-2.5">
                    <span className="flex items-center gap-1">
                      <span className="truncate text-[14px] font-bold text-ink">{v.name}</span>
                      <Verified className="size-4 shrink-0" />
                    </span>
                    <span className="block truncate text-[12px] text-ink/60">{v.trade}</span>
                    <span className="mt-1 flex items-center gap-1 text-[12px]">
                      <Star className="size-3.5 fill-star text-star" />
                      <span className="font-bold text-ink">{v.reviews ? v.rating : "New"}</span>
                      {v.reviews > 0 && <span className="text-ink/55">({v.reviews})</span>}
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* How it works */}
        <section className="rounded-2xl border border-line bg-white p-4">
          <h2 className="text-[17px] font-extrabold tracking-tight text-ink">How it works</h2>
          <ol className="mt-3 grid grid-cols-3 gap-2">
            {steps.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="flex flex-col items-center text-center">
                <span className="relative grid size-11 place-items-center rounded-full bg-mint text-primary">
                  <Icon className="size-5" />
                  <span className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-primary text-[11px] font-bold text-white">{i + 1}</span>
                </span>
                <span className="mt-1.5 text-[13px] font-bold text-ink">{title}</span>
                <span className="text-[12px] text-ink/65">{text}</span>
              </li>
            ))}
          </ol>
        </section>

        {/* For professionals */}
        <Link href="/become-vendor" className="flex items-center gap-3 rounded-2xl bg-forest p-4 text-white active:opacity-95">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/10 text-[#86efac]">
            <Store className="size-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-bold">Are you a professional?</span>
            <span className="block text-[13px] text-white/75">Get customers in Gujranwala. Join free.</span>
          </span>
          <ChevronRight className="size-5 text-white/70" />
        </Link>
      </div>
    </div>
  );
}

function SectionTitle({ title, href }: { title: string; href: string }) {
  return (
    <div className="mb-2.5 flex items-center justify-between">
      <h2 className="text-[17px] font-extrabold tracking-tight text-ink">{title}</h2>
      <Link href={href} className="flex items-center text-[14px] font-bold text-primary">
        See all <ChevronRight className="size-4" />
      </Link>
    </div>
  );
}
