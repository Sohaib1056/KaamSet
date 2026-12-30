import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CalendarCheck,
  ChevronRight,
  HandCoins,
  Headphones,
  LayoutGrid,
  MapPin,
  Search,
  SlidersHorizontal,
  Star,
  UsersRound,
} from "lucide-react";
import { CategoryIcon } from "@/components/category-icon";
import { Photo } from "@/components/photo";
import { Verified } from "@/components/ui";
import type { Category, Vendor } from "@/lib/data";
import { images } from "@/lib/images";
import { unsplash } from "@/lib/utils";

const trust = [
  { icon: BadgeCheck, title: "Checked", text: "pros" },
  { icon: HandCoins, title: "Cash", text: "after work" },
  { icon: Headphones, title: "Local", text: "support" },
];

const steps = [
  { icon: Search, title: "Find a service", text: "Pick what you need and compare ratings." },
  { icon: CalendarCheck, title: "Book a visit", text: "Choose a day and time that suits you." },
  { icon: HandCoins, title: "Pay in cash", text: "Agree the price, pay after the work." },
];

/** The public home page on phones, laid out like an app home screen. Tablets and laptops show the website home. */
export function HomeMobile({ categories, vendors }: { categories: Category[]; vendors: Vendor[] }) {
  const popular = categories.filter((c) => c.image).slice(0, 6);
  return (
    <div className="bg-[#f4f6f5] pb-2 md:hidden">
      {/* Where and what */}
      <section className="relative overflow-hidden rounded-b-[30px] bg-forest px-4 pb-12 pt-4 text-white">
        <div className="pointer-events-none absolute -left-16 -top-20 size-56 rounded-full bg-brand/20 blur-3xl" aria-hidden />
        {/* Our professionals, fading into the green on the left */}
        <div className="pointer-events-none absolute right-0 top-0 h-[148px] w-[52%] [mask-image:linear-gradient(to_right,transparent,black_40%)]" aria-hidden>
          <Image src={images.heroMobile} alt="" fill priority sizes="52vw" className="object-cover object-[70%_20%]" />
        </div>
        <span className="relative inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[13px] font-semibold">
          <MapPin className="size-3.5 text-[#86efac]" /> Gujranwala, Pakistan
        </span>
        <h1 className="relative mt-3 max-w-[60%] text-[26px] font-extrabold leading-[1.15] tracking-tight">
          What do you need
          <br />
          <span className="text-[#86efac]">done today?</span>
        </h1>
        <Link
          href="/vendors"
          className="relative mt-4 flex h-[54px] items-center gap-3 rounded-2xl bg-white pl-4 pr-1.5 text-[15px] text-ink/55 shadow-[0_14px_30px_-16px_rgba(0,0,0,0.7)] active:scale-[0.99]"
        >
          <Search className="size-5 shrink-0 text-primary" />
          <span className="flex-1 truncate">Search plumber, electrician...</span>
          <span className="grid size-[42px] place-items-center rounded-xl bg-primary text-white">
            <SlidersHorizontal className="size-[18px]" />
          </span>
        </Link>
      </section>

      {/* Why KaamSet, lifted over the green */}
      <section className="relative z-10 mx-4 -mt-7 grid grid-cols-3 divide-x divide-line rounded-2xl border border-line bg-white py-3 shadow-[0_12px_28px_-18px_rgba(17,43,32,0.55)]">
        {trust.map(({ icon: Icon, title, text }) => (
          <div key={title} className="flex items-center justify-center gap-2 px-1">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-mint text-primary">
              <Icon className="size-4" />
            </span>
            <span className="leading-tight">
              <span className="block text-[13px] font-bold text-ink">{title}</span>
              <span className="block text-[11px] text-ink/60">{text}</span>
            </span>
          </div>
        ))}
      </section>

      <div className="space-y-6 pt-6">
        {/* All services */}
        <section className="px-4">
          <SectionTitle title="Our services" href="/services" />
          <div className="grid grid-cols-4 gap-x-2 gap-y-4">
            {categories.slice(0, 7).map((c) => (
              <Link key={c.slug} href={`/vendors?category=${c.slug}`} className="flex flex-col items-center gap-1.5 text-center active:opacity-70">
                <span className="grid size-[58px] place-items-center rounded-[18px] border border-line bg-white text-primary shadow-[0_6px_14px_-10px_rgba(17,43,32,0.5)]">
                  <CategoryIcon name={c.icon} className="size-[26px]" />
                </span>
                <span className="line-clamp-2 text-[12px] font-semibold leading-tight text-ink">{c.name}</span>
              </Link>
            ))}
            <Link href="/services" className="flex flex-col items-center gap-1.5 text-center active:opacity-70">
              <span className="grid size-[58px] place-items-center rounded-[18px] bg-primary text-white shadow-[0_8px_16px_-10px_rgba(21,128,61,0.9)]">
                <LayoutGrid className="size-[26px]" />
              </span>
              <span className="text-[12px] font-semibold leading-tight text-ink">See all</span>
            </Link>
          </div>
        </section>

        {/* Post a need */}
        <section className="px-4">
          <Link href="/post-job" className="relative flex min-h-[132px] overflow-hidden rounded-3xl bg-gradient-to-br from-primary to-forest text-white active:opacity-95">
            <div className="relative z-10 flex w-[62%] flex-col justify-center p-4">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#86efac]">Not sure who to call?</p>
              <p className="mt-1 text-[18px] font-extrabold leading-snug">Post your need, get offers</p>
              <span className="mt-3 inline-flex w-fit items-center gap-1 rounded-full bg-white px-3.5 py-1.5 text-[13px] font-bold text-forest">
                Post now <ArrowRight className="size-3.5" />
              </span>
            </div>
            <div className="absolute inset-y-3 right-3 w-[36%] overflow-hidden rounded-2xl">
              <Image src={images.biggerJob} alt="" fill sizes="36vw" className="object-cover" />
            </div>
          </Link>
        </section>

        {/* Popular services with photos */}
        {popular.length > 0 && (
          <section>
            <div className="px-4">
              <SectionTitle title="Popular in Gujranwala" href="/services" />
            </div>
            <Rail>
              {popular.map((c) => (
                <Link key={c.slug} href={`/vendors?category=${c.slug}`} className="relative h-[150px] w-[128px] shrink-0 snap-start overflow-hidden rounded-2xl bg-mint active:opacity-90">
                  <Photo src={unsplash(c.image, 300)} alt="" fill sizes="128px" className="object-cover" />
                  <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
                  <span className="absolute inset-x-0 bottom-0 p-2.5 text-[14px] font-bold leading-tight text-white">{c.name}</span>
                </Link>
              ))}
            </Rail>
          </section>
        )}

        {/* Top professionals */}
        {vendors.length > 0 && (
          <section>
            <div className="px-4">
              <SectionTitle title="Top rated professionals" href="/vendors" />
            </div>
            <Rail>
              {vendors.slice(0, 8).map((v) => (
                <Link key={v.id} href={`/vendors/${v.id}`} className="w-[230px] shrink-0 snap-start rounded-2xl border border-line bg-white p-3 active:opacity-90">
                  <span className="flex gap-3">
                    <span className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-mint">
                      <Photo src={unsplash(v.photo, 160)} alt={v.name} fill sizes="56px" className="object-cover" />
                    </span>
                    <span className="min-w-0">
                      <span className="flex items-center gap-1">
                        <span className="truncate text-[15px] font-bold text-ink">{v.name}</span>
                        {v.checks.length > 1 && <Verified className="size-4 shrink-0" />}
                      </span>
                      <span className="block truncate text-[13px] text-ink/60">{v.trade}</span>
                      <span className="mt-0.5 flex items-center gap-1 text-[12px]">
                        <Star className="size-3.5 fill-star text-star" />
                        <span className="font-bold text-ink">{v.reviews ? v.rating.toFixed(1) : "New"}</span>
                        {v.reviews > 0 && <span className="text-ink/55">({v.reviews})</span>}
                      </span>
                    </span>
                  </span>
                  <span className="mt-3 flex items-center justify-between border-t border-line pt-2.5 text-[12px]">
                    <span className="flex min-w-0 items-center gap-1 text-ink/65">
                      <MapPin className="size-3.5 shrink-0" />
                      <span className="truncate">{v.area}</span>
                    </span>
                    <span className="shrink-0 rounded-full bg-mint px-2.5 py-1 font-bold text-primary">Book</span>
                  </span>
                </Link>
              ))}
            </Rail>
          </section>
        )}

        {/* How it works */}
        <section className="mx-4 rounded-3xl border border-line bg-white p-4">
          <h2 className="text-[17px] font-extrabold tracking-tight text-ink">How KaamSet works</h2>
          <ol className="mt-3">
            {steps.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="relative flex gap-3 pb-4 last:pb-0">
                {i < steps.length - 1 && <span className="absolute left-[19px] top-10 h-[calc(100%-40px)] w-0.5 bg-mint" aria-hidden />}
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-mint text-primary">
                  <Icon className="size-[18px]" />
                </span>
                <span className="pt-0.5">
                  <span className="block text-[15px] font-bold text-ink">{title}</span>
                  <span className="block text-[13px] text-ink/65">{text}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>

        {/* For professionals */}
        <section className="px-4">
          <Link href="/become-vendor" className="relative flex min-h-[120px] items-center overflow-hidden rounded-3xl bg-forest text-white active:opacity-95">
            <span className="absolute inset-y-3 right-3 w-[36%] overflow-hidden rounded-2xl">
              <Image src={images.vendorBanner} alt="" fill sizes="36vw" className="object-cover object-right" />
            </span>
            <span className="relative flex w-[62%] flex-col p-4">
              <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#86efac]">
                <UsersRound className="size-3.5" /> For professionals
              </span>
              <span className="mt-1 text-[18px] font-extrabold leading-snug">Get customers near you</span>
              <span className="mt-2 inline-flex w-fit items-center gap-1 text-[13px] font-bold text-white/90">
                Join KaamSet free <ChevronRight className="size-4" />
              </span>
            </span>
          </Link>
        </section>
      </div>
    </div>
  );
}

/** A row of cards to swipe sideways. */
function Rail({ children }: { children: React.ReactNode }) {
  return <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">{children}</div>;
}

function SectionTitle({ title, href }: { title: string; href: string }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="text-[18px] font-extrabold tracking-tight text-ink">{title}</h2>
      <Link href={href} className="flex items-center text-[13px] font-bold text-primary">
        See all <ChevronRight className="size-4" />
      </Link>
    </div>
  );
}
