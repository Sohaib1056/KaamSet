import Link from "next/link";
import { BadgeCheck, CalendarCheck, HandCoins, Headphones, MapPin, Search, Star, UsersRound } from "lucide-react";
import { AppHero, AppSearch, liftedCard, PhotoBanner, Rail, SectionTitle, ServiceTiles } from "@/components/app-home";
import { Photo } from "@/components/photo";
import { Verified } from "@/components/ui";
import type { Category, Vendor } from "@/lib/data";
import { images } from "@/lib/images";
import { cn, unsplash } from "@/lib/utils";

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
      <AppHero>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[13px] font-semibold">
          <MapPin className="size-3.5 text-[#86efac]" /> Gujranwala, Pakistan
        </span>
        <h1 className="mt-3 max-w-[60%] text-[26px] font-extrabold leading-[1.15] tracking-tight">
          What do you need
          <br />
          <span className="text-[#86efac]">done today?</span>
        </h1>
        <AppSearch />
      </AppHero>

      {/* Why KaamSet, lifted over the green */}
      <section className={cn(liftedCard, "mx-4 grid grid-cols-3 divide-x divide-line py-3")}>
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
          <ServiceTiles categories={categories} />
        </section>

        {/* Post a need */}
        <section className="px-4">
          <PhotoBanner href="/post-job" eyebrow="Not sure who to call?" title="Post your need, get offers" cta="Post now" photo={images.biggerJob} />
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
          <PhotoBanner
            href="/become-vendor"
            tone="forest"
            eyebrow={<><UsersRound className="size-3.5" /> For professionals</>}
            title="Get customers near you"
            cta="Join free"
            photo={images.vendorBanner}
            focus="object-[74%_22%]"
          />
        </section>
      </div>
    </div>
  );
}
