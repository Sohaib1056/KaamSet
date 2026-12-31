import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronRight, LayoutGrid, Search, SlidersHorizontal } from "lucide-react";
import { CategoryIcon } from "@/components/category-icon";
import type { Category } from "@/lib/data";
import { images } from "@/lib/images";
import { cn } from "@/lib/utils";

/** Pieces of the phone app home screens: the public home and the customer and vendor dashboards share them. */

/** Green top of an app home: our professionals' photo on the right, fading into the green. */
export function AppHero({
  children,
  photo = images.heroMobile,
  focus = "object-[70%_20%]",
  className,
}: {
  children: React.ReactNode;
  photo?: string;
  /** Which part of the photo stays in view. */
  focus?: string;
  className?: string;
}) {
  return (
    <section className={cn("relative overflow-hidden rounded-b-[30px] bg-forest px-4 pb-12 pt-4 text-white", className)}>
      <div className="pointer-events-none absolute -left-16 -top-20 size-56 rounded-full bg-brand/20 blur-3xl" aria-hidden />
      <div className="pointer-events-none absolute right-0 top-0 h-[148px] w-[52%] [mask-image:linear-gradient(to_right,transparent,black_40%)]" aria-hidden>
        <Image src={photo} alt="" fill priority sizes="52vw" className={cn("object-cover", focus)} />
      </div>
      <div className="relative">{children}</div>
    </section>
  );
}

/** The big search box that opens the professionals search. */
export function AppSearch({ href = "/vendors", placeholder = "Search plumber, electrician..." }: { href?: string; placeholder?: string }) {
  return (
    <Link
      href={href}
      className="mt-4 flex h-[54px] items-center gap-3 rounded-2xl bg-white pl-4 pr-1.5 text-[15px] text-ink/55 shadow-[0_14px_30px_-16px_rgba(0,0,0,0.7)] active:scale-[0.99]"
    >
      <Search className="size-5 shrink-0 text-primary" />
      <span className="flex-1 truncate">{placeholder}</span>
      <span className="grid size-[42px] place-items-center rounded-xl bg-primary text-white">
        <SlidersHorizontal className="size-[18px]" />
      </span>
    </Link>
  );
}

/** A white card lifted over the bottom of the green hero. */
export const liftedCard =
  "relative z-10 -mt-7 rounded-2xl border border-line bg-white shadow-[0_12px_28px_-18px_rgba(17,43,32,0.55)]";

/** Seven services as icon tiles, then "See all". */
export function ServiceTiles({ categories, allHref = "/services" }: { categories: Category[]; allHref?: string }) {
  return (
    <div className="grid grid-cols-4 gap-x-2 gap-y-4">
      {categories.slice(0, 7).map((c) => (
        <Link key={c.slug} href={`/vendors?category=${c.slug}`} className="flex flex-col items-center gap-1.5 text-center active:opacity-70">
          <span className="grid size-[58px] place-items-center rounded-[18px] border border-line bg-white text-primary shadow-[0_6px_14px_-10px_rgba(17,43,32,0.5)]">
            <CategoryIcon name={c.icon} className="size-[26px]" />
          </span>
          <span className="line-clamp-2 text-[12px] font-semibold leading-tight text-ink">{c.name}</span>
        </Link>
      ))}
      <Link href={allHref} className="flex flex-col items-center gap-1.5 text-center active:opacity-70">
        <span className="grid size-[58px] place-items-center rounded-[18px] bg-primary text-white shadow-[0_8px_16px_-10px_rgba(21,128,61,0.9)]">
          <LayoutGrid className="size-[26px]" />
        </span>
        <span className="text-[12px] font-semibold leading-tight text-ink">See all</span>
      </Link>
    </div>
  );
}

/** A green banner with its photo in a rounded frame on the right. */
export function PhotoBanner({
  href,
  eyebrow,
  title,
  cta,
  photo,
  focus = "object-center",
  tone = "gradient",
}: {
  href: string;
  eyebrow: React.ReactNode;
  title: string;
  cta: string;
  photo: string;
  /** Where the person is in a wide photo, e.g. "object-[74%_25%]". */
  focus?: string;
  tone?: "gradient" | "forest";
}) {
  return (
    <Link
      href={href}
      className={cn(
        "relative flex min-h-[128px] overflow-hidden rounded-3xl text-white active:opacity-95",
        tone === "gradient" ? "bg-gradient-to-br from-primary to-forest" : "bg-forest",
      )}
    >
      <span className="relative z-10 flex w-[62%] flex-col justify-center p-4">
        <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#86efac]">{eyebrow}</span>
        <span className="mt-1 text-[18px] font-extrabold leading-snug">{title}</span>
        <span className="mt-3 inline-flex w-fit items-center gap-1 rounded-full bg-white px-3.5 py-1.5 text-[13px] font-bold text-forest">
          {cta} <ArrowRight className="size-3.5" />
        </span>
      </span>
      <span className="absolute inset-y-3 right-3 w-[36%] overflow-hidden rounded-2xl">
        <Image src={photo} alt="" fill sizes="36vw" className={cn("object-cover", focus)} />
      </span>
    </Link>
  );
}

export function SectionTitle({ title, href, link = "See all" }: { title: string; href?: string; link?: string }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="text-[18px] font-extrabold tracking-tight text-ink">{title}</h2>
      {href && (
        <Link href={href} className="flex items-center text-[13px] font-bold text-primary">
          {link} <ChevronRight className="size-4" />
        </Link>
      )}
    </div>
  );
}

/** A row of cards to swipe sideways. */
export function Rail({ children }: { children: React.ReactNode }) {
  return <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">{children}</div>;
}

/** Phones: the green top of a detail screen (a booking), under the app bar. Laptops keep their own heading. */
export function DetailHero({ eyebrow, title, badge, facts }: { eyebrow: string; title: string; badge?: React.ReactNode; facts: React.ReactNode[] }) {
  return (
    <section className="relative -mx-4 -mt-4 overflow-hidden rounded-b-[28px] bg-forest px-4 pb-5 pt-4 text-white md:-mx-6 md:px-6 lg:hidden">
      <div className="pointer-events-none absolute -right-16 -top-20 size-56 rounded-full bg-brand/20 blur-3xl" aria-hidden />
      <p className="relative text-[12px] font-bold uppercase tracking-[0.12em] text-[#86efac]">{eyebrow}</p>
      <h2 className="relative mt-1 text-[22px] font-extrabold leading-tight tracking-tight">{title}</h2>
      {badge && <div className="relative mt-2">{badge}</div>}
      <div className="relative mt-3 flex flex-wrap gap-2">
        {facts.filter(Boolean).map((f, i) => (
          <span key={i} className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1 text-[13px] font-semibold">
            {f}
          </span>
        ))}
      </div>
    </section>
  );
}
