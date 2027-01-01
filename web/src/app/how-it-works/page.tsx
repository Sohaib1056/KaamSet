import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  CalendarCheck,
  Check,
  ClipboardList,
  Handshake,
  MessageCircle,
  Search,
  ShieldCheck,
  Star,
  ThumbsUp,
  UserCheck,
  UserPlus,
  Wallet,
} from "lucide-react";
import { images } from "@/lib/images";

export const metadata: Metadata = { title: "How It Works" };

const customer = [
  { icon: Search, title: "Search and Compare", text: "Browse services and professionals. Check ratings, reviews and checks." },
  { icon: UserPlus, title: "Sign Up Free", text: "Create your account with your email to contact anyone." },
  { icon: CalendarCheck, title: "Book or Post Your Need", text: "Book a visit directly, or post what you need and get several offers." },
  { icon: MessageCircle, title: "Chat and Agree the Price", text: "Talk in your portal. No work starts before you agree." },
  { icon: Wallet, title: "Pay in Cash", text: "Pay the professional directly, after the work is done." },
  { icon: ThumbsUp, title: "Leave a Review", text: "Rate the job to help your neighbours choose well." },
];

const vendor = [
  { icon: UserCheck, title: "Register Free", text: "Create your account and add your services, areas, hours and photos." },
  { icon: ShieldCheck, title: "Choose a Plan and Get Verified", text: "With a paid plan we check your phone, CNIC, business and skills, and add your badges." },
  { icon: ClipboardList, title: "Get Requests and Send Offers", text: "Accept bookings and send offers on what customers near you need." },
  { icon: Banknote, title: "Get Paid and Grow", text: "Customers pay you in cash. Good reviews bring more work." },
];

const ways = [
  {
    icon: CalendarCheck,
    title: "Book a Visit",
    tag: "Best for quick jobs",
    text: "Pick a professional you like and choose a day and time.",
    points: ["Repairs, fittings and services", "Choose the day and time", "Professional confirms in the app"],
    href: "/vendors",
    cta: "Find a professional",
  },
  {
    icon: ClipboardList,
    title: "Post Your Need",
    tag: "Best for bigger work",
    text: "Describe the work once and let professionals come to you.",
    points: ["Painting, renovation and shifting", "Get several offers", "Compare and hire the best one"],
    href: "/post-job",
    cta: "Post your need",
  },
];

const promises = [
  { icon: BadgeCheck, title: "Checked Professionals" },
  { icon: Handshake, title: "Price Agreed First" },
  { icon: Banknote, title: "Pay in Cash After Work" },
  { icon: Star, title: "Real Customer Reviews" },
];

export default function HowItWorksPage() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br max-md:rounded-b-[28px] md:-mt-[84px] from-forest via-[#145c32] to-primary text-white">
        <div className="pointer-events-none absolute -left-20 -top-24 size-72 rounded-full bg-brand/25 blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute -bottom-28 -right-16 size-80 rounded-full bg-brand/20 blur-3xl" aria-hidden />
        <div className="container-page relative pb-6 pt-1 text-center max-md:text-left md:pb-12 md:pt-[124px]">
          <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-[#86efac] max-md:hidden">KaamSet</p>
          <h1 className="mx-auto mt-2 max-w-3xl text-[24px] font-extrabold leading-[1.15] tracking-[-0.02em] max-md:sr-only md:text-[42px]">
            How KaamSet Works
          </h1>
          <p className="mx-auto max-w-xl text-[15px] leading-6 text-white/85 md:mt-3 md:text-[17px] md:leading-7">
            Find, book and pay local professionals in a few simple steps.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <a href="#customers" className="inline-flex h-12 items-center rounded-full bg-white px-7 font-bold text-ink transition hover:bg-white/90">
              I Need a Service
            </a>
            <a href="#professionals" className="inline-flex h-12 items-center rounded-full border-2 border-white/70 px-7 font-bold text-white transition hover:bg-white/10">
              I Offer a Service
            </a>
          </div>
        </div>
      </section>

      {/* Promise strip */}
      <div className="border-b border-line bg-white">
        <ul className="container-page grid grid-cols-2 gap-x-4 gap-y-3 py-5 lg:grid-cols-4">
          {promises.map(({ icon: Icon, title }) => (
            <li key={title} className="flex items-center justify-center gap-2.5 text-[15px] font-semibold text-ink">
              <span className="grid size-9 place-items-center rounded-xl bg-mint text-primary">
                <Icon className="size-[18px]" aria-hidden />
              </span>
              {title}
            </li>
          ))}
        </ul>
      </div>

      {/* For customers */}
      <section id="customers" className="container-page scroll-mt-28 py-12 md:py-16">
        <div className="grid items-center gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-14">
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-mint shadow-[0_24px_50px_-28px_rgba(17,43,32,0.5)]">
            <Image src={images.howCustomer} quality={90} alt="A customer checking a job with a KaamSet professional" fill sizes="(max-width: 1024px) 100vw, 45vw" className="object-cover object-[48%_center]" />
          </div>
          <div>
            <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-primary">For customers</p>
            <h2 className="mt-2 text-[26px] font-bold leading-tight text-ink md:text-[34px]">Get Help in Six Easy Steps</h2>
            <Timeline steps={customer} />
            <Link href="/vendors" className="mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-primary px-7 font-bold text-white transition hover:bg-primary-hover">
              Find a Professional <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Two ways to hire */}
      <section className="bg-mint py-12 md:py-16">
        <div className="container-page">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-primary">Two ways to hire</p>
            <h2 className="mt-2 text-[26px] font-bold leading-tight text-ink md:text-[34px]">Book Directly or Get Offers</h2>
          </div>
          <div className="mx-auto mt-8 grid max-w-5xl gap-5 md:grid-cols-2">
            {ways.map(({ icon: Icon, title, tag, text, points, href, cta }) => (
              <div key={title} className="flex flex-col rounded-3xl border border-primary/20 bg-white p-6 shadow-[0_10px_28px_-16px_rgba(17,43,32,0.45)] md:p-8">
                <div className="flex items-center justify-between gap-3">
                  <span className="grid size-14 place-items-center rounded-2xl bg-primary text-white">
                    <Icon className="size-6" aria-hidden />
                  </span>
                  <span className="rounded-full bg-mint px-3 py-1 text-xs font-bold text-primary">{tag}</span>
                </div>
                <h3 className="mt-5 text-[22px] font-bold text-ink">{title}</h3>
                <p className="mt-1.5 text-ink/70">{text}</p>
                <ul className="mt-5 space-y-2.5">
                  {points.map((p) => (
                    <li key={p} className="flex items-center gap-2.5 text-[15px] font-medium text-ink">
                      <span className="grid size-5 place-items-center rounded-full bg-brand text-white">
                        <Check className="size-3.5" strokeWidth={3} aria-hidden />
                      </span>
                      {p}
                    </li>
                  ))}
                </ul>
                <Link href={href} className="mt-7 inline-flex h-12 w-fit items-center gap-2 rounded-full border-2 border-primary px-6 font-bold text-primary transition hover:bg-primary hover:text-white">
                  {cta} <ArrowRight className="size-4" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* For professionals */}
      <section id="professionals" className="container-page scroll-mt-28 py-12 md:py-16">
        <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
          <div className="order-2 lg:order-1">
            <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-primary">For professionals</p>
            <h2 className="mt-2 text-[26px] font-bold leading-tight text-ink md:text-[34px]">Grow Your Work with KaamSet</h2>
            <Timeline steps={vendor} />
            <Link href="/become-vendor" className="mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-primary px-7 font-bold text-white transition hover:bg-primary-hover">
              Become a Vendor <ArrowRight className="size-4" />
            </Link>
          </div>
          <div className="relative order-1 aspect-[4/3] overflow-hidden rounded-3xl bg-mint shadow-[0_24px_50px_-28px_rgba(17,43,32,0.5)] lg:order-2">
            <Image src="/images/hiw-vendor-pro.jpg" quality={90} alt="A KaamSet electrician at work" fill sizes="(max-width: 1024px) 100vw, 45vw" className="object-cover object-[center_30%]" />
          </div>
        </div>
      </section>
    </>
  );
}

function Timeline({ steps }: { steps: { icon: React.ElementType; title: string; text: string }[] }) {
  return (
    <ol className="mt-7">
      {steps.map(({ icon: Icon, title, text }, i) => (
        <li key={title} className="relative flex gap-4 pb-6 last:pb-0">
          {i < steps.length - 1 && <span className="absolute left-6 top-14 h-[calc(100%-3.5rem)] w-0.5 -translate-x-1/2 bg-primary/20" aria-hidden />}
          <span className="relative grid size-12 shrink-0 place-items-center rounded-2xl border border-primary/20 bg-mint text-primary">
            <Icon className="size-5" aria-hidden />
            <span className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-primary text-[11px] font-bold text-white">{i + 1}</span>
          </span>
          <span className="pt-0.5">
            <span className="block text-[17px] font-bold text-ink">{title}</span>
            <span className="text-[15px] text-ink/70">{text}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
