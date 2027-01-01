import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  BarChart3,
  Briefcase,
  Check,
  ClipboardList,
  HandCoins,
  IdCard,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
  Wallet,
  Wrench,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { vendorPlans } from "@/lib/vendor-portal";
import { siteInfo } from "@/lib/catalog";
import { BecomeVendorMobile } from "./become-vendor-mobile";

export const metadata: Metadata = { title: "Become a Vendor" };

const JOIN = "/register?role=vendor";

const promises = [
  { icon: HandCoins, title: "Free to Register" },
  { icon: BadgeCheck, title: "No Commission" },
  { icon: Wallet, title: "Paid in Cash by Customers" },
  { icon: MapPin, title: "You Choose Your Areas" },
];

const benefits = [
  { icon: Users, title: "Get Seen First", text: "Paid plans put you at the top, on the home page and in suggestions." },
  { icon: ShieldCheck, title: "Trust Badges", text: "Get verified with a paid plan and show customers they can trust you." },
  { icon: Sparkles, title: "AI Tools", text: "Paid plans include AI help to write listings and offers." },
  { icon: BarChart3, title: "One Simple Dashboard", text: "Requests, jobs, reviews and earnings in one place." },
];

const steps = [
  { icon: UserCheck, title: "Register Free", text: "Create your account and add your skills, areas, hours and photos." },
  { icon: ShieldCheck, title: "Choose a Plan and Get Verified", text: "Pick a paid plan. Our team completes your checks and adds your badges." },
  { icon: ClipboardList, title: "Get Requests and Send Offers", text: "Accept bookings and send offers on what customers near you need." },
  { icon: Banknote, title: "Do the Work, Get Paid", text: "Customers pay you in cash. Good reviews bring more work." },
];

const levels = [
  { icon: Phone, title: "Phone Verified", text: "Confirm your mobile number." },
  { icon: IdCard, title: "CNIC Verified", text: "We check your national ID." },
  { icon: Briefcase, title: "Business Verified", text: "For shops and registered businesses." },
  { icon: Wrench, title: "Skills Checked", text: "Our team checks your work and skills." },
];

export default async function BecomeVendorPage() {
  // Prices as the admin set them in Settings → Plan Prices.
  const { prices } = await siteInfo();
  const priceOf = { Basic: null, Verified: prices.verified, Featured: prices.featured } as const;
  const plans = vendorPlans.map((p) => ({ ...p, price: priceOf[p.name] === null ? p.price : `PKR ${priceOf[p.name]!.toLocaleString("en-PK")}` }));
  return (
    <>
      <BecomeVendorMobile join={JOIN} promises={promises} benefits={benefits} steps={steps} levels={levels} plans={plans} />
      {/* The website page, from tablets up. */}
      <div className="max-md:hidden">
        {/* Hero */}
        <section className="relative overflow-hidden bg-gradient-to-br max-md:rounded-b-[28px] md:-mt-[84px] from-forest via-[#145c32] to-primary text-white">
          <div className="pointer-events-none absolute -left-20 -top-24 size-72 rounded-full bg-brand/25 blur-3xl" aria-hidden />
          <div className="pointer-events-none absolute -bottom-28 right-1/3 size-80 rounded-full bg-brand/20 blur-3xl" aria-hidden />
          <div className="container-page relative grid items-center gap-10 pb-10 pt-6 md:pb-12 md:pt-[124px] lg:grid-cols-[1.15fr_1fr]">
            <div className="text-center lg:text-left">
              <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-[#86efac] max-md:hidden">For professionals</p>
              <h1 className="mt-2 text-[32px] font-extrabold leading-[1.12] tracking-[-0.02em] md:text-[46px]">
                Get More Customers in Your Area
              </h1>
              <p className="mx-auto mt-4 max-w-xl text-[16px] leading-7 text-white/85 md:text-[17px] lg:mx-0">
                Create a free KaamSet profile, list your services and get work from people near you.
              </p>
              <ul className="mx-auto mt-6 flex w-fit flex-col gap-2.5 text-left lg:mx-0">
                {["Free to register, no commission", "Customers pay you directly in cash", "You choose your areas and hours"].map((t) => (
                  <li key={t} className="flex items-center gap-2.5 text-[15px] font-medium">
                    <span className="grid size-5 place-items-center rounded-full bg-brand text-forest">
                      <Check className="size-3.5" strokeWidth={3} aria-hidden />
                    </span>
                    {t}
                  </li>
                ))}
              </ul>
              <div className="mt-8 flex flex-wrap justify-center gap-3 lg:justify-start">
                <a href="#plans" className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-7 font-bold text-ink transition hover:bg-white/90">
                  Create Free Profile <ArrowRight className="size-4" />
                </a>
                <a href="#steps" className="inline-flex h-12 items-center rounded-full border-2 border-white/70 px-7 font-bold text-white transition hover:bg-white/10">
                  How It Works
                </a>
              </div>
            </div>
            <div className="relative mx-auto aspect-square w-full max-w-[460px] overflow-hidden rounded-[32px] border-4 border-white/15 shadow-[0_30px_60px_-30px_rgba(0,0,0,0.6)]">
              <Image src="/images/bv-hero.jpg" alt="A smiling KaamSet professional" fill priority quality={90} sizes="(max-width: 1024px) 90vw, 460px" className="object-cover" />
            </div>
          </div>
        </section>

        {/* Promise strip */}
        <div className="border-b border-line bg-white">
          <ul className="container-page grid grid-cols-2 gap-x-4 gap-y-3 py-4 lg:grid-cols-4">
            {promises.map(({ icon: Icon, title }) => (
              <li key={title} className="flex items-center justify-center gap-2.5 text-[15px] font-semibold text-ink">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-mint text-primary">
                  <Icon className="size-[18px]" aria-hidden />
                </span>
                {title}
              </li>
            ))}
          </ul>
        </div>

        {/* Benefits */}
        <section className="container-page py-8 md:py-10">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-primary">Why KaamSet</p>
            <h2 className="mt-2 text-[26px] font-bold leading-tight text-ink md:text-[34px]">Why Professionals Join Us</h2>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {benefits.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-3xl border-2 border-primary/25 bg-white shadow-[0_14px_34px_-16px_rgba(17,43,32,0.55)] p-6 transition hover:-translate-y-0.5 hover:border-primary/60">
                <span className="grid size-14 place-items-center rounded-2xl bg-primary text-white">
                  <Icon className="size-6" aria-hidden />
                </span>
                <h3 className="mt-4 text-[17px] font-bold text-ink">{title}</h3>
                <p className="mt-1 text-[15px] text-ink/70">{text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Steps + verification */}
        <section id="steps" className="scroll-mt-28 bg-mint py-8 md:py-10">
          <div className="container-page grid items-start gap-10 lg:grid-cols-2 lg:gap-14">
            <div>
              <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-primary">Get started</p>
              <h2 className="mt-2 text-[26px] font-bold leading-tight text-ink md:text-[34px]">Start in Four Steps</h2>
              <ol className="mt-6 space-y-3">
                {steps.map(({ icon: Icon, title, text }, i) => (
                  <li key={title} className="flex items-center gap-4 rounded-2xl border-2 border-primary/25 bg-white shadow-[0_14px_34px_-16px_rgba(17,43,32,0.55)] p-4">
                    <span className="relative grid size-12 shrink-0 place-items-center rounded-2xl bg-primary text-white">
                      <Icon className="size-5" aria-hidden />
                      <span className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full border-2 border-white bg-brand text-[10px] font-bold text-forest">{i + 1}</span>
                    </span>
                    <span>
                      <span className="block text-[17px] font-bold text-ink">{title}</span>
                      <span className="text-[15px] text-ink/70">{text}</span>
                    </span>
                  </li>
                ))}
              </ol>
              <a href="#plans" className="mt-6 inline-flex h-12 items-center gap-2 rounded-full bg-primary px-7 font-bold text-white transition hover:bg-primary-hover">
                Create Free Profile <ArrowRight className="size-4" />
              </a>
            </div>

            <div className="rounded-3xl border-2 border-primary/25 bg-white shadow-[0_14px_34px_-16px_rgba(17,43,32,0.55)] p-6 md:p-8">
              <div className="flex items-center gap-4">
                <span className="relative size-16 shrink-0 overflow-hidden rounded-2xl">
                  <Image src="/images/bv-steps.jpg" alt="" fill quality={90} sizes="64px" className="object-cover" />
                </span>
                <div>
                  <p className="flex items-center gap-1.5 text-lg font-bold text-ink">
                    Your trust badges <BadgeCheck className="size-5 fill-brand text-white" aria-hidden />
                  </p>
                  <p className="text-sm text-ink/70">Four levels of checks, included in paid plans.</p>
                </div>
              </div>
              <ol className="mt-6 space-y-3">
                {levels.map(({ icon: Icon, title, text }, i) => (
                  <li key={title} className="flex items-center gap-4 rounded-2xl border-2 border-primary/20 bg-mint/50 p-4">
                    <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary text-white">
                      <Icon className="size-5" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-bold text-ink">{title}</span>
                      <span className="text-sm text-ink/70">{text}</span>
                    </span>
                    <span className="shrink-0 rounded-full bg-primary px-2.5 py-1 text-xs font-bold text-white">Level {i + 1}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* Plans */}
        <section className="container-page py-8 md:py-10">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-primary">Plans</p>
            <h2 className="mt-2 text-[26px] font-bold leading-tight text-ink md:text-[34px]">Choose the Right Plan for You</h2>
            <p className="mt-3 text-ink/70">Start free. Upgrade any time to get verified and reach more customers.</p>
          </div>
          <div id="plans" className="mx-auto mt-8 grid max-w-6xl scroll-mt-28 gap-5 md:scroll-mt-32 lg:grid-cols-3">
            {plans.map((p) => (
              <div
                key={p.name}
                className={cn(
                  "relative flex flex-col rounded-3xl p-7",
                  p.highlight
                    ? "bg-gradient-to-br from-forest to-primary text-white shadow-[0_24px_50px_-24px_rgba(21,128,61,0.7)]"
                    : "border-2 border-primary/25 bg-white shadow-[0_14px_34px_-16px_rgba(17,43,32,0.55)]",
                )}
              >
                {p.highlight && (
                  <span className="absolute -top-3 left-7 rounded-full bg-brand px-3 py-1 text-xs font-bold text-forest">Most popular</span>
                )}
                <h3 className="text-xl font-bold">{p.name}</h3>
                <div className="mt-3 flex items-baseline gap-1.5">
                  <span className="text-4xl font-extrabold">{p.price}</span>
                  <span className={p.highlight ? "text-white/75" : "text-muted"}>{p.note}</span>
                </div>
                <ul className={cn("mt-6 flex-1 space-y-3 border-t pt-6", p.highlight ? "border-white/20" : "border-line")}>
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5 text-[15px]">
                      <span className={cn("mt-0.5 grid size-5 shrink-0 place-items-center rounded-full", p.highlight ? "bg-brand text-forest" : "bg-mint text-primary")}>
                        <Check className="size-3.5" strokeWidth={3} aria-hidden />
                      </span>
                      {f}
                    </li>
                  ))}
                  {p.missing.map((f) => (
                    <li key={f} className="flex items-start gap-2.5 text-[15px] text-muted">
                      <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-gray-100 text-muted">
                        <X className="size-3.5" strokeWidth={3} aria-hidden />
                      </span>
                      {f}
                    </li>
                  ))}
                </ul>
                <Link
                  href={`${JOIN}&plan=${p.name.toLowerCase()}`}
                  className={cn(
                    "mt-8 inline-flex h-12 w-full items-center justify-center rounded-full font-bold transition",
                    p.highlight ? "bg-white text-ink hover:bg-white/90" : "border-2 border-primary text-primary hover:bg-primary hover:text-white",
                  )}
                >
                  {p.price === "Free" ? "Register free" : `Choose ${p.name}`}
                </Link>
              </div>
            ))}
          </div>
          <p className="mt-5 text-center text-sm text-muted">Our team activates paid plans for you. No online payment needed. Prices may change.</p>
        </section>
      </div>
    </>
  );
}
