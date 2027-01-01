import type { Metadata } from "next";
import Image from "next/image";
import {
  AirVent,
  BadgeCheck,
  Banknote,
  ClipboardList,
  Hammer,
  HandCoins,
  MessageSquareText,
  PaintRoller,
  PartyPopper,
  ShieldCheck,
  Sparkles,
  Truck,
  UserPlus,
  Users,
} from "lucide-react";
import { PostJobCta } from "./post-job-cta";
import { PostJobMobile } from "./post-job-mobile";

export const metadata: Metadata = { title: "Post Your Need" };

const jobTypes = [
  { icon: PaintRoller, title: "House Painting", text: "Paint one room or the whole house." },
  { icon: Hammer, title: "Repair and Renovation", text: "Kitchen, bathroom, doors and woodwork." },
  { icon: AirVent, title: "AC Installation", text: "Fit new ACs or move old ones." },
  { icon: Truck, title: "House Shifting", text: "Packing, loading and moving." },
  { icon: Sparkles, title: "Deep Cleaning", text: "Move-in, move-out or full home." },
  { icon: PartyPopper, title: "Events", text: "Decor, catering, sound and photos." },
];

const reasons = [
  { icon: HandCoins, title: "Free to Post", text: "Posting a job costs nothing." },
  { icon: Users, title: "Several Prices", text: "Compare them and pick one." },
  { icon: ShieldCheck, title: "Checked Professionals", text: "Phone and CNIC checked." },
  { icon: Banknote, title: "Pay in Cash", text: "Only after the work is done." },
];

const steps = [
  { icon: UserPlus, title: "Create Your Free Account", text: "Sign up with your mobile number in a minute." },
  { icon: ClipboardList, title: "Post Your Need", text: "Add the service, area, timing and a few photos." },
  { icon: MessageSquareText, title: "Get Prices and Compare", text: "Professionals send their price. Chat and ask questions." },
  { icon: Banknote, title: "Hire and Pay in Cash", text: "Choose one professional. Pay after the work is done." },
];

export default function PostJobPage() {
  return (
    <>
      <PostJobMobile reasons={reasons} steps={steps} jobTypes={jobTypes} />
      {/* The website page, from tablets up. */}
      <div className="max-md:hidden">
        <section className="relative overflow-hidden bg-gradient-to-br max-md:rounded-b-[28px] md:-mt-[84px] from-forest via-[#145c32] to-primary text-white">
          <div className="pointer-events-none absolute -left-20 -top-24 size-72 rounded-full bg-brand/25 blur-3xl" aria-hidden />
          <div className="pointer-events-none absolute -bottom-28 -right-16 size-80 rounded-full bg-brand/20 blur-3xl" aria-hidden />
          <div className="container-page relative pb-6 pt-1 text-center max-md:text-left md:pb-12 md:pt-[124px]">
            <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-[#86efac] max-md:hidden">KaamSet</p>
            <h1 className="mx-auto mt-2 max-w-3xl text-[24px] font-extrabold leading-[1.15] tracking-[-0.02em] max-md:sr-only md:text-[42px]">
              Post Your Need, Get a Professional
            </h1>
            <p className="mx-auto max-w-xl text-[15px] leading-6 text-white/85 md:mt-3 md:text-[17px] md:leading-7">
              For bigger work. Tell us what you need, and professionals near you reply with their price.
            </p>
            <PostJobCta className="mt-7 justify-center" light />
          </div>
        </section>

        <section className="container-page grid items-center gap-10 pb-10 pt-12 md:pb-12 md:pt-16 lg:grid-cols-2">
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-mint shadow-[0_24px_50px_-28px_rgba(17,43,32,0.5)]">
            <Image src="/images/why-checked.jpg" alt="A KaamSet professional showing an offer to a customer" fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover object-[35%_center]" />
          </div>
          <div>
            <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-primary">How it works</p>
            <h2 className="mt-2 text-[26px] font-bold leading-tight text-ink md:text-[32px]">Four Simple Steps</h2>
            <ol className="mt-6 space-y-5">
              {steps.map(({ icon: Icon, title, text }, i) => (
                <li key={title} className="flex gap-4">
                  <span className="relative grid size-12 shrink-0 place-items-center rounded-2xl border border-primary/15 bg-mint text-primary">
                    <Icon className="size-5" aria-hidden />
                    <span className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-primary text-[11px] font-bold text-white">{i + 1}</span>
                  </span>
                  <span>
                    <span className="block text-[17px] font-bold text-ink">{title}</span>
                    <span className="text-muted">{text}</span>
                  </span>
                </li>
              ))}
            </ol>
            <p className="mt-6 flex items-center gap-2 text-sm text-muted">
              <BadgeCheck className="size-4 text-primary" aria-hidden /> Only checked professionals can reply.
            </p>
            <PostJobCta className="mt-6" />
          </div>
        </section>

        {/* What you can post */}
        <section className="bg-mint py-10 md:py-12">
          <div className="container-page">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-primary">Ideas</p>
              <h2 className="mt-2 text-[26px] font-bold leading-tight text-ink md:text-[32px]">What Can You Post?</h2>
              <p className="mt-3 text-muted">Any work that needs a visit, a quote or more than one day.</p>
            </div>
            <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {jobTypes.map(({ icon: Icon, title, text }) => (
                <div key={title} className="flex items-center gap-4 rounded-2xl border border-primary/20 bg-white p-5 shadow-[0_10px_28px_-16px_rgba(17,43,32,0.45)] transition hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-[0_16px_36px_-16px_rgba(17,43,32,0.5)]">
                  <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary text-white">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <span>
                    <span className="block text-[17px] font-bold text-ink">{title}</span>
                    <span className="text-[15px] text-ink/70">{text}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Why post on KaamSet */}
        <section className="container-page py-10 md:py-12">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-primary">Why KaamSet</p>
            <h2 className="mt-2 text-[26px] font-bold leading-tight text-ink md:text-[32px]">Why Post Your Need Here?</h2>
          </div>
          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {reasons.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-3xl border border-primary/20 bg-white p-6 text-center shadow-[0_10px_28px_-16px_rgba(17,43,32,0.45)] transition hover:-translate-y-0.5 hover:border-primary/50">
                <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary text-white">
                  <Icon className="size-6" aria-hidden />
                </span>
                <p className="mt-4 text-[17px] font-bold text-ink">{title}</p>
                <p className="mt-1 text-[15px] text-ink/70">{text}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
