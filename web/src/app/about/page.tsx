import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Check, HeartHandshake, LayoutGrid, MapPin, Percent, ShieldCheck } from "lucide-react";
import { cardClass, GreenHero } from "@/components/green-hero";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "About Us" };

const facts = [
  { icon: LayoutGrid, value: "Unlimited", label: "Services" },
  { icon: MapPin, value: "Gujranwala", label: "Our first city" },
  { icon: BadgeCheck, value: "4 levels", label: "Of checks" },
  { icon: Percent, value: "0%", label: "Commission" },
];

const values = [
  { icon: ShieldCheck, title: "Trust First", text: "Professionals are checked before they appear. Badges show exactly what we verified." },
  { icon: MapPin, title: "Local by Design", text: "We start in Gujranwala and open new areas only when customers have real choice." },
  { icon: HeartHandshake, title: "Fair for Everyone", text: "Prices are agreed face to face. Professionals keep everything they earn." },
];

const plan = [
  { title: "Launch in Gujranwala", text: "Checked professionals for every kind of service, all over the city." },
  { title: "More Services and Areas", text: "Grow across Gujranwala with more trades and neighbourhoods." },
  { title: "New Cities and the App", text: "Bring KaamSet to more cities, with a mobile app for customers and professionals." },
];

export default function AboutPage() {
  return (
    <>
      <GreenHero title="About KaamSet" subtitle="We connect people with trusted local professionals, close to home." />

      {/* Story */}
      <section className="container-page grid items-center gap-10 py-10 md:py-12 lg:grid-cols-2 lg:gap-14">
        <div className="relative aspect-[5/4] overflow-hidden rounded-3xl bg-mint shadow-[0_24px_50px_-28px_rgba(17,43,32,0.5)]">
          <Image src="/images/about-team.jpg" alt="KaamSet professionals" fill quality={90} sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
        </div>
        <div>
          <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-primary">Our story</p>
          <h2 className="mt-2 text-[26px] font-bold leading-tight text-ink md:text-[34px]">Skilled People, Close to Home</h2>
          <p className="mt-4 text-[16px] leading-7 text-ink/75">
            Finding a good plumber, electrician or tutor should not depend on luck. KaamSet brings checked local professionals into one place, so
            you can compare, chat and hire with confidence.
          </p>
          <p className="mt-3 text-[16px] leading-7 text-ink/75">
            For professionals, KaamSet is a free way to get more customers nearby, build a good name with reviews, and grow their work.
          </p>
          <ul className="mt-5 space-y-2.5">
            {["Checked professionals only", "Price agreed before work starts", "Pay in cash after the work"].map((t) => (
              <li key={t} className="flex items-center gap-2.5 text-[15px] font-semibold text-ink">
                <span className="grid size-5 place-items-center rounded-full bg-brand text-white">
                  <Check className="size-3.5" strokeWidth={3} aria-hidden />
                </span>
                {t}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Facts */}
      <section className="container-page pb-10 md:pb-12">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {facts.map(({ icon: Icon, value, label }) => (
            <div key={label} className={cn(cardClass, "flex flex-col items-start gap-3 p-4 sm:flex-row sm:items-center sm:gap-4 sm:p-5")}>
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary text-white">
                <Icon className="size-5" aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="block break-words text-[19px] font-extrabold leading-tight text-ink sm:text-[22px]">{value}</span>
                <span className="text-sm text-ink/70">{label}</span>
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Values */}
      <section className="bg-mint py-10 md:py-12">
        <div className="container-page">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-primary">What we believe</p>
            <h2 className="mt-2 text-[26px] font-bold leading-tight text-ink md:text-[34px]">Our Values</h2>
          </div>
          <div className="mt-7 grid gap-4 md:grid-cols-3">
            {values.map(({ icon: Icon, title, text }) => (
              <div key={title} className={cn(cardClass, "p-6")}>
                <span className="grid size-14 place-items-center rounded-2xl bg-primary text-white">
                  <Icon className="size-6" aria-hidden />
                </span>
                <h3 className="mt-4 text-[19px] font-bold text-ink">{title}</h3>
                <p className="mt-1 text-[15px] text-ink/70">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Plan */}
      <section className="container-page py-10 md:py-12">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-primary">Where we are going</p>
          <h2 className="mt-2 text-[26px] font-bold leading-tight text-ink md:text-[34px]">Our Plan</h2>
        </div>
        <ol className="mt-7 grid gap-4 md:grid-cols-3">
          {plan.map(({ title, text }, i) => (
            <li key={title} className={cn(cardClass, "p-6", i === 0 && "border-primary/60")}>
              <div className="flex items-center justify-between">
                <span className="grid size-11 place-items-center rounded-full bg-primary text-[17px] font-extrabold text-white">{i + 1}</span>
                {i === 0 && <span className="rounded-full bg-brand px-3 py-1 text-xs font-bold text-forest">Now</span>}
              </div>
              <h3 className="mt-4 text-[19px] font-bold text-ink">{title}</h3>
              <p className="mt-1 text-[15px] text-ink/70">{text}</p>
            </li>
          ))}
        </ol>

        <div className="mt-10 flex flex-col items-center justify-between gap-6 rounded-3xl bg-gradient-to-br from-forest via-[#145c32] to-primary p-8 text-center text-white md:flex-row md:p-10 md:text-left">
          <div>
            <h2 className="text-[24px] font-bold md:text-[30px]">Ready to Get Started?</h2>
            <p className="mt-1 text-white/85">Find help today, or join as a professional.</p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/vendors" className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-7 font-bold text-ink transition hover:bg-white/90">
              Find a Professional <ArrowRight className="size-4" />
            </Link>
            <Link href="/become-vendor" className="inline-flex h-12 items-center rounded-full border-2 border-white/70 px-7 font-bold text-white transition hover:bg-white/10">
              Become a Vendor
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
