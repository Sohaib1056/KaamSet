import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Ban,
  Camera,
  Check,
  Clock,
  Handshake,
  HeartHandshake,
  MessageCircle,
  PauseCircle,
  ShieldCheck,
  X,
} from "lucide-react";
import { cardClass, GreenHero } from "@/components/green-hero";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Vendor Guidelines" };

const rules = [
  { icon: MessageCircle, title: "Reply Quickly", text: "Accept or decline requests as soon as you can. Fast replies win more work." },
  { icon: Clock, title: "Be on Time", text: "Arrive at the agreed time. Running late? Message the customer before the visit." },
  { icon: Handshake, title: "Agree the Price First", text: "Check the work and agree the price before you start. Extra work needs approval." },
  { icon: Camera, title: "Keep Your Profile Honest", text: "Use real photos of you and your work. Keep services and hours up to date." },
  { icon: HeartHandshake, title: "Respect Customers", text: "Be polite, keep the work area clean and respect the customer's home." },
  { icon: ShieldCheck, title: "Do Quality Work", text: "Finish the job properly. Good work brings good reviews and more customers." },
];

const dos = [
  "Confirm the visit time in chat",
  "Explain the problem and the price clearly",
  "Bring the right tools and parts",
  "Clean up after the work",
  "Ask the customer to leave a review",
];

const donts = [
  "Change the price after agreeing it",
  "Ask for advance payment without reason",
  "Send someone else without telling the customer",
  "Use fake photos or fake reviews",
  "Share the customer's number or details",
];

const steps = [
  { icon: AlertTriangle, title: "Warning", text: "We contact you and explain what went wrong." },
  { icon: PauseCircle, title: "Profile Paused", text: "Your profile and badges are hidden for a while." },
  { icon: Ban, title: "Account Removed", text: "For serious or repeated problems, the account is closed." },
];

export default function VendorGuidelinesPage() {
  return (
    <>
      <GreenHero title="Vendor guidelines" subtitle="Simple rules to give customers a great experience and grow your work." />

      {/* Intro */}
      <section className="container-page pt-10 md:pt-12">
        <div className={cn(cardClass, "flex flex-col items-center gap-5 p-5 text-center sm:flex-row sm:text-left md:p-6")}>
          <span className="relative size-20 shrink-0 overflow-hidden rounded-2xl">
            <Image src="/images/bv-steps.jpg" alt="" fill quality={90} sizes="80px" className="object-cover" />
          </span>
          <div className="flex-1">
            <p className="text-[19px] font-bold text-ink">The KaamSet standard</p>
            <p className="mt-1 text-[15px] text-ink/70">
              Customers choose KaamSet because they trust our professionals. Following these rules keeps your badges, reviews and customers coming.
            </p>
          </div>
        </div>
      </section>

      {/* Rules */}
      <section className="container-page py-10 md:py-12">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-primary">Our rules</p>
          <h2 className="mt-2 text-[26px] font-bold leading-tight text-ink md:text-[34px]">Six Golden Rules</h2>
        </div>
        <ol className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rules.map(({ icon: Icon, title, text }, i) => (
            <li key={title} className={cn(cardClass, "p-6")}>
              <div className="flex items-center justify-between">
                <span className="grid size-14 place-items-center rounded-2xl bg-primary text-white">
                  <Icon className="size-6" aria-hidden />
                </span>
                <span className="text-[34px] font-extrabold leading-none text-primary/15">0{i + 1}</span>
              </div>
              <h3 className="mt-4 text-[19px] font-bold text-ink">{title}</h3>
              <p className="mt-1 text-[15px] text-ink/70">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Do and don't */}
      <section className="bg-mint py-10 md:py-12">
        <div className="container-page">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-primary">On every job</p>
            <h2 className="mt-2 text-[26px] font-bold leading-tight text-ink md:text-[34px]">Do This, Not That</h2>
          </div>
          <div className="mx-auto mt-7 grid max-w-5xl gap-5 md:grid-cols-2">
            <div className={cn(cardClass, "p-6 md:p-7")}>
              <p className="flex items-center gap-2.5 text-[19px] font-bold text-ink">
                <span className="grid size-9 place-items-center rounded-xl bg-brand text-white">
                  <Check className="size-5" strokeWidth={3} aria-hidden />
                </span>
                Always do
              </p>
              <ul className="mt-5 space-y-3">
                {dos.map((t) => (
                  <li key={t} className="flex items-start gap-3 text-[15px] font-medium text-ink">
                    <Check className="mt-0.5 size-5 shrink-0 text-brand" strokeWidth={3} aria-hidden />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
            <div className={cn(cardClass, "border-danger/25 p-6 md:p-7")}>
              <p className="flex items-center gap-2.5 text-[19px] font-bold text-ink">
                <span className="grid size-9 place-items-center rounded-xl bg-danger text-white">
                  <X className="size-5" strokeWidth={3} aria-hidden />
                </span>
                Never do
              </p>
              <ul className="mt-5 space-y-3">
                {donts.map((t) => (
                  <li key={t} className="flex items-start gap-3 text-[15px] font-medium text-ink">
                    <X className="mt-0.5 size-5 shrink-0 text-danger" strokeWidth={3} aria-hidden />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* If rules are broken */}
      <section className="container-page py-10 md:py-12">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-primary">Fair for everyone</p>
          <h2 className="mt-2 text-[26px] font-bold leading-tight text-ink md:text-[34px]">If a Rule Is Broken</h2>
          <p className="mt-3 text-ink/70">We always listen to both sides before we act.</p>
        </div>
        <ol className="mx-auto mt-7 grid max-w-5xl gap-4 md:grid-cols-3">
          {steps.map(({ icon: Icon, title, text }, i) => (
            <li key={title} className={cn(cardClass, "p-6 text-center")}>
              <span className={cn("mx-auto grid size-14 place-items-center rounded-2xl text-white", i === 0 ? "bg-warning" : i === 1 ? "bg-[#ea580c]" : "bg-danger")}>
                <Icon className="size-6" aria-hidden />
              </span>
              <p className="mt-4 text-xs font-bold uppercase tracking-[0.1em] text-muted">Step {i + 1}</p>
              <h3 className="mt-1 text-[19px] font-bold text-ink">{title}</h3>
              <p className="mt-1 text-[15px] text-ink/70">{text}</p>
            </li>
          ))}
        </ol>

        <div className="mt-10 flex flex-col items-center justify-between gap-6 rounded-3xl bg-gradient-to-br from-forest via-[#145c32] to-primary p-8 text-center text-white md:flex-row md:p-10 md:text-left">
          <div>
            <h2 className="text-[24px] font-bold md:text-[30px]">Ready to Grow Your Work?</h2>
            <p className="mt-1 text-white/85">Register free, or ask our team anything.</p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/become-vendor" className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-7 font-bold text-ink transition hover:bg-white/90">
              Become a Vendor <ArrowRight className="size-4" />
            </Link>
            <Link href="/contact" className="inline-flex h-12 items-center rounded-full border-2 border-white/70 px-7 font-bold text-white transition hover:bg-white/10">
              Contact Support
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
