import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  Headphones,
  LayoutGrid,
  Search,
  ShieldCheck,
  Star,
  Banknote,
  UsersRound,
} from "lucide-react";
import { SearchBar } from "@/components/search-bar";
import { ButtonLink, Verified } from "@/components/ui";
import { listCategories, listCities, listVendors } from "@/lib/catalog";
import { images } from "@/lib/images";
import { cn, unsplash, plural } from "@/lib/utils";
import { Photo } from "@/components/photo";
import { HomeMobile } from "./home-mobile";

const steps = [
  {
    icon: Search,
    title: "Find a Service",
    text: "Choose your area and service.",
  },
  {
    icon: UsersRound,
    title: "Compare Professionals",
    text: "Check ratings and reviews.",
  },
  {
    icon: CalendarCheck,
    title: "Book a Visit",
    text: "Choose a date and time.",
  },
];

const reasons = [
  {
    icon: ShieldCheck,
    photo: images.whyChecked,
    title: "Checked Profiles",
    text: "We check contact details and work samples.",
  },
  {
    icon: Banknote,
    photo: images.whyPricing,
    title: "Pay in Cash",
    text: "Pay the professional directly after the work is done.",
  },
  {
    icon: Headphones,
    photo: images.whySupport,
    title: "Local Support",
    text: "Get help with your booking.",
  },
];

const stories = [
  {
    name: "Ayesha Khan",
    service: "Plumbing",
    photo: images.reviewAyesha,
    quote: "The leak was fixed in one visit.",
  },
  {
    name: "Faisal Ahmed",
    service: "AC repair",
    photo: images.reviewFaisal,
    quote: "I booked a technician the same day.",
  },
  {
    name: "Sana Ali",
    service: "Cleaning",
    photo: images.reviewSana,
    quote: "The team arrived right on time.",
  },
];

/** Plus Jakarta's punctuation is wide; pull it in so "KaamSet." reads as one word at display sizes. */
function P({ children }: { children: string }) {
  return <span className="-ml-[0.14em]">{children}</span>;
}

function Heading({
  title,
  text,
  center = false,
}: {
  title: string;
  text?: string;
  center?: boolean;
}) {
  return (
    <div className={cn("mb-5 md:mb-6", center && "text-center")}>
      <h2 className="text-[28px] font-extrabold leading-[1.15] tracking-[-0.02em] text-ink md:text-[40px]">
        {title}
      </h2>
      {text && (
        <p className="mt-2 text-[16px] leading-7 text-ink/70 md:text-[18px]">
          {text}
        </p>
      )}
    </div>
  );
}

export default async function Home() {
  const [categories, vendors, cities] = await Promise.all([listCategories(), listVendors(), listCities()]);
  const featured = vendors.slice(0, 3);
  const cityNames = cities.map((c) => c.name);

  return (
    <>
      <HomeMobile categories={categories} vendors={vendors} />
      {/* Tablets and laptops: the website home */}
      <div className="max-md:hidden">
      {/* Hero: the banner image carries the headline; only the search bar sits on top of it */}
      <section className="relative bg-[#0f3d1f] lg:-mt-[84px]">
        <h1 className="sr-only">
          Find Trusted Local Professionals. Book Skilled Help Near You in
          Gujranwala.
        </h1>
        {/* Phones: the printed text in the wide banner gets too small, so show real text and only the people */}
        <div className="relative overflow-hidden md:hidden">
          <div className="px-4 pb-3 pt-5 text-white">
            <p className="text-[24px] font-extrabold leading-[1.15] tracking-tight" aria-hidden>
              Find trusted local professionals
            </p>
            <p className="mt-1.5 text-[14px] text-white/85" aria-hidden>Book skilled help near you in Gujranwala.</p>
          </div>
          <div className="relative mx-4 aspect-[16/9] max-h-[230px] overflow-hidden rounded-2xl ring-1 ring-white/15">
            <Image src={images.heroMobile} alt="KaamSet plumber, electrician, technician and cleaner" fill priority sizes="(max-width: 768px) 100vw, 1px" className="object-cover object-[center_22%]" />
          </div>
          <ul className="mx-4 mt-3 grid grid-cols-3 gap-2">
            {[
              { icon: ShieldCheck, label: "Checked profiles" },
              { icon: CalendarCheck, label: "Easy booking" },
              { icon: Headphones, label: "Local support" },
            ].map(({ icon: Icon, label }) => (
              <li key={label} className="flex items-center justify-center gap-1.5 rounded-xl bg-white/10 px-1.5 py-2 text-center text-[11.5px] font-semibold leading-tight text-white">
                <Icon className="size-4 shrink-0 text-brand" aria-hidden /> {label}
              </li>
            ))}
          </ul>
        </div>
        <div className="relative hidden aspect-[1829/860] w-full md:block">
          <Image
            src={images.hero}
            alt="Find trusted local professionals: a KaamSet plumber, electrician, technician and cleaner. Checked profiles, easy booking, local support."
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />
          {/* Lined up under the printed headline, which starts about 5% from the left */}
          <div className="absolute left-[4.9%] top-[62%] hidden w-[42%] min-w-[480px] lg:block">
            <SearchBar cities={cityNames} placeholder="Search for a service" />
          </div>
        </div>
        <div className="container-page py-5 md:py-7 lg:hidden">
          <SearchBar cities={cityNames} placeholder="Search for a service" />
        </div>
      </section>

      {/* Popular services */}
      <section className="container-page pt-8 md:pt-12">
        <Heading
          title="Popular services in Gujranwala"
          text="Everyday home and property services, from trusted local professionals."
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-5 lg:grid-cols-5">
          {categories.slice(0, 4).map((c) => (
            <Link
              key={c.slug}
              href={`/vendors?category=${c.slug}`}
              className="group relative aspect-square overflow-hidden rounded-2xl bg-mint shadow-sm ring-1 ring-black/5"
            >
              <Image
                src={unsplash(c.image, 600)}
                alt=""
                fill
                sizes="(max-width: 640px) 50vw, 20vw"
                className="object-cover transition duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/5 to-transparent" />
              <span className="absolute inset-x-4 bottom-4 text-[18px] font-bold text-white md:text-[21px]">
                {c.name}
              </span>
            </Link>
          ))}
          <Link
            href="/services"
            className="group flex aspect-square flex-col items-center justify-center gap-4 rounded-2xl bg-mint text-primary ring-1 ring-primary/10 transition hover:bg-[#d9f7e8] sm:col-span-2 sm:aspect-auto lg:col-span-1 lg:aspect-square"
          >
            <LayoutGrid className="size-14" strokeWidth={1.75} aria-hidden />
            <span className="flex items-center gap-2 text-[18px] font-semibold md:text-[20px]">
              View more{" "}
              <ArrowRight className="size-5 transition group-hover:translate-x-1" />
            </span>
          </Link>
        </div>
      </section>

      {/* Top professionals */}
      <section className="container-page pt-8 md:pt-12">
        <div className="flex flex-wrap items-start justify-between gap-x-6">
          <Heading
            title="Top professionals nearby"
            text="Trusted, reviewed and available in Gujranwala."
          />
          <Link
            href="/vendors"
            className="mb-5 inline-flex h-12 items-center gap-2 rounded-xl border-2 border-primary/70 px-5 text-[16px] font-semibold text-primary transition hover:bg-mint md:mt-2"
          >
            View All Professionals <ArrowRight className="size-5" />
          </Link>
        </div>
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {featured.map((v, i) => (
            <article
              key={v.id}
              className={cn(
                "flex overflow-hidden rounded-2xl border border-line bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-16px_rgba(17,43,32,0.25)]",
                i === 2 && "md:col-span-2 lg:col-span-1",
              )}
            >
              <Link
                href={`/vendors/${v.id}`}
                className="relative w-[46%] shrink-0 bg-mint"
                aria-label={v.name}
              >
                <Photo
                  src={unsplash(v.photo, 400)}
                  alt={v.name}
                  fill
                  sizes="(max-width: 768px) 46vw, 200px"
                  className="object-cover"
                />
              </Link>
              <div className="flex min-w-0 flex-1 flex-col p-5">
                <Link
                  href={`/vendors/${v.id}`}
                  className="flex items-center gap-1.5"
                >
                  <span className="truncate text-[18px] font-bold text-ink">
                    {v.name}
                  </span>
                  <Verified className="size-5 shrink-0" />
                </Link>
                <span className="mt-0.5 text-[15px] text-ink/60">
                  {v.trade}
                </span>
                <span className="mt-2.5 flex items-center gap-1.5 text-[15px]">
                  <Star className="size-[18px] fill-star text-star" />
                  <span className="font-bold">{v.rating}</span>
                  <span className="text-ink/60">({plural(v.reviews, "review")})</span>
                </span>
                <span className="mt-3 inline-flex w-fit rounded-lg bg-mint px-3 py-1.5 text-[15px] font-semibold text-ink">
                  {v.experience} years experience
                </span>
                <Link
                  href={`/vendors/${v.id}#book`}
                  className="mt-4 inline-flex h-12 items-center justify-center rounded-xl bg-primary text-[16px] font-semibold text-white transition hover:bg-primary-hover"
                >
                  Book Visit
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="mt-8 md:mt-12">
        <div className="bg-mint py-10 md:py-14">
          <div className="container-page">
            <h2 className="text-center text-[30px] font-extrabold tracking-[-0.02em] md:text-[40px]">
              How It Works
            </h2>
            <ol className="mt-7 grid gap-8 sm:grid-cols-3 md:mt-9">
              {steps.map(({ icon: Icon, title, text }, i) => (
                <li
                  key={title}
                  className="relative flex flex-col items-center text-center"
                >
                  <span className="grid size-20 place-items-center rounded-full bg-white text-primary shadow-[0_8px_24px_-10px_rgba(21,128,61,0.35)] md:size-24">
                    <Icon
                      className="size-9 md:size-11"
                      strokeWidth={1.9}
                      aria-hidden
                    />
                  </span>
                  {i < steps.length - 1 && (
                    <span
                      className="absolute left-[calc(50%+64px)] right-[calc(-50%+64px)] top-10 hidden items-center sm:flex md:top-12"
                      aria-hidden
                    >
                      <span className="h-0 flex-1 border-t-[3px] border-dotted border-primary" />
                      <ArrowRight
                        className="-ml-1 size-5 text-primary"
                        strokeWidth={2.5}
                      />
                    </span>
                  )}
                  <h3 className="mt-5 text-[19px] font-bold text-ink md:text-[21px]">
                    {i + 1}. {title}
                  </h3>
                  <p className="mt-1 text-[15px] text-ink/75 md:text-[17px]">
                    {text}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* Post your need (full width) */}
      <section className="mt-8 border-y border-line bg-white md:mt-12">
        <div className="grid lg:grid-cols-2">
          <div className="relative min-h-[240px] sm:min-h-[320px]">
            <Image
              src={images.biggerJob}
              alt="KaamSet painter rolling a wall"
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover object-[52%_center]"
            />
          </div>

          <div className="flex items-center px-5 py-9 sm:px-10 md:py-10 xl:px-16">
            <div className="max-w-[520px]">
              <p className="text-[13px] font-bold uppercase tracking-[0.12em] text-primary">
                Post your need
              </p>
              <h2 className="mt-2 text-[26px] font-extrabold leading-tight tracking-[-0.02em] text-ink md:text-[32px]">
                Get a Professional for Your Big Job
              </h2>
              <p className="mt-2.5 text-[16px] leading-7 text-ink/75">
                Share the work and your budget. Professionals near you reply
                with their price, and you choose one.
              </p>

              <ol className="mt-5 space-y-2.5">
                {[
                  "Create your free account",
                  "Post what you need and your budget",
                  "Get prices and choose a professional",
                ].map((t, i) => (
                  <li
                    key={t}
                    className="flex items-center gap-3 text-[15px] font-semibold text-ink"
                  >
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-[13px] font-bold text-white">
                      {i + 1}
                    </span>
                    {t}
                  </li>
                ))}
              </ol>

              <div className="mt-7 flex flex-wrap gap-3">
                <ButtonLink href="/register?next=%2Fdashboard%2Fpost-job" size="lg" className="gap-2 px-7">
                  Sign Up to Post Your Need{" "}
                  <ArrowRight className="size-5" aria-hidden />
                </ButtonLink>
                <ButtonLink
                  href="/login?next=%2Fdashboard%2Fpost-job"
                  variant="outline"
                  size="lg"
                  className="border-2 border-primary px-8 text-primary hover:bg-mint"
                >
                  Sign In
                </ButtonLink>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Why choose */}
      <section className="container-page pt-12 md:pt-20">
        <Heading title="Why choose KaamSet?" center />
        <div className="grid gap-8 md:grid-cols-3 md:gap-6 lg:gap-8">
          {reasons.map(({ icon: Icon, photo, title, text }) => (
            <div key={title}>
              <div className="relative aspect-video overflow-hidden rounded-2xl bg-mint shadow-sm">
                <Image
                  src={photo}
                  alt=""
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover"
                />
              </div>
              <div className="mt-5 flex gap-4 px-1">
                <Icon
                  className="mt-0.5 size-10 shrink-0 text-brand"
                  strokeWidth={1.9}
                  aria-hidden
                />
                <div>
                  <h3 className="text-[19px] font-bold text-ink md:text-[21px]">
                    {title}
                  </h3>
                  <p className="mt-1 text-[16px] leading-6 text-ink/75 md:text-[17px] md:leading-7">
                    {text}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Customer stories (full width) */}
      <section className="mt-10 bg-mint md:mt-16">
        <div className="container-page py-12 md:py-[72px]">
          <h2 className="text-[28px] font-extrabold tracking-[-0.02em] md:text-[40px]">
            Customer Stories
          </h2>
          <div className="mt-7 grid gap-4 md:grid-cols-3 md:gap-5">
            {stories.map((s) => (
              <figure
                key={s.name}
                className="flex items-center gap-5 rounded-2xl border border-line bg-white p-5 shadow-sm md:p-6"
              >
                <div className="relative size-20 shrink-0 overflow-hidden rounded-full bg-mint md:size-24">
                  <Image
                    src={s.photo}
                    alt=""
                    fill
                    sizes="96px"
                    className="object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex gap-0.5" aria-label="5 out of 5 stars">
                    {Array.from({ length: 5 }, (_, i) => (
                      <Star
                        key={i}
                        className="size-[18px] fill-star text-star"
                      />
                    ))}
                  </div>
                  <blockquote className="mt-2 text-[17px] font-medium leading-6 text-ink md:text-[18px]">
                    “{s.quote}”
                  </blockquote>
                  <figcaption className="mt-3">
                    <span className="block text-[16px] font-bold text-ink">
                      {s.name}
                    </span>
                    <span className="block text-[14px] text-ink/65">
                      {s.service}
                    </span>
                  </figcaption>
                </div>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* Vendor banner */}
      <section className="container-page py-8 md:py-12">
        <div className="relative overflow-hidden rounded-3xl bg-forest">
          <div className="absolute inset-0 hidden md:block">
            <Image
              src={images.vendorBanner}
              alt="Smiling KaamSet professional"
              fill
              sizes="(max-width: 1320px) 100vw, 1240px"
              className="object-cover object-right"
            />
            <div className="absolute inset-y-0 left-0 w-3/5 bg-gradient-to-r from-forest via-forest/70 to-transparent" />
          </div>
          <div className="relative max-w-xl px-7 py-9 md:px-14 md:py-11">
            <h2 className="text-[30px] font-extrabold leading-[1.08] tracking-[-0.025em] text-white md:text-[42px]">
              Grow your business
              <br />
              <span className="text-brand">
                with KaamSet<P>.</P>
              </span>
            </h2>
            <p className="mt-4 max-w-md text-[16px] leading-7 text-white/85 md:text-[17px]">
              Get more job opportunities in Gujranwala, connect with genuine
              customers and build your local reputation.
            </p>
            <ButtonLink
              href="/become-vendor"
              variant="white"
              size="lg"
              className="mt-6 px-10 font-bold text-ink hover:text-ink"
            >
              Become a Vendor
            </ButtonLink>
          </div>
        </div>
      </section>
      </div>
    </>
  );
}
