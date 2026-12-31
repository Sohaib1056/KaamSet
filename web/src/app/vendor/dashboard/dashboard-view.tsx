"use client";

import Link from "next/link";
import { ArrowRight, BriefcaseBusiness, Check, ChevronRight, Crown, Eye, FileText, Inbox, Lock, Plus, Star, UserRound, Wrench } from "lucide-react";
import { cn } from "@/lib/utils";
import { AppHero, liftedCard, PhotoBanner } from "@/components/app-home";
import { images } from "@/lib/images";
import { LoadState } from "@/components/portal-ui";
import { dayLabel } from "@/lib/bookings";
import { useApi } from "@/lib/use-api";
import { pkr, planName, statusLabel } from "@/lib/vendor-api";
import { planPerks, vendorPlans, type PlanName, type ServiceStatus } from "@/lib/vendor-portal";
import type { VendorDashboard } from "@/lib/vendor-stats";
import { Greeting } from "./greeting";

const card = "rounded-2xl border-2 border-primary/20 bg-white shadow-[0_10px_26px_-16px_rgba(17,43,32,0.45)] max-lg:border max-lg:border-line";
const statIcons = [Eye, Inbox, Wrench, Star];
const statusTone: Record<ServiceStatus, string> = {
  Live: "bg-mint text-primary",
  "Under review": "bg-sky-50 text-sky-700",
  "Changes needed": "bg-warning-soft text-amber-800",
  Paused: "bg-gray-100 text-ink/80",
};

/** The phone home screen's big buttons. */
const quickActions = [
  { href: "/vendor/requests", label: "Bookings", icon: Inbox },
  { href: "/vendor/quotes", label: "Quotes", icon: FileText },
  { href: "/vendor/jobs", label: "Find Work", icon: BriefcaseBusiness },
  { href: "/vendor/services/new", label: "Add Service", icon: Plus },
];

const rank: Record<PlanName, number> = { Basic: 0, Verified: 1, Featured: 2 };
const memberSince = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "Asia/Karachi" });

export function DashboardView() {
  const { data, error, reload } = useApi<VendorDashboard>("/vendor/dashboard");
  if (!data) return <LoadState error={error} onRetry={reload} />;
  return <Home d={data} />;
}

function Home({ d }: { d: VendorDashboard }) {
  const setupSteps = d.steps;
  const done = setupSteps.filter((s) => s.done).length;
  const percent = Math.round((done / setupSteps.length) * 100);
  const next = setupSteps.find((s) => !s.done);
  const plan = planName[d.plan];
  const st = d.stats;
  const waiting = [st.services.underReview && `${st.services.underReview} under review`, st.services.changesNeeded && `${st.services.changesNeeded} need changes`].filter(Boolean).join(", ");
  const vendorStats = [
    { label: "Profile views", value: String(st.views), note: "Last 7 days" },
    { label: "Booking requests", value: st.requests.limit ? `${st.requests.used} / ${st.requests.limit}` : String(st.requests.used), note: st.requests.limit ? "This month on Basic" : "This month, no limit" },
    { label: "Live services", value: String(st.services.live), note: waiting || (st.services.live ? "All checked" : "Add a service to go live") },
    { label: "Rating", value: st.reviews ? st.rating.toFixed(1) : "—", note: st.reviews ? `From ${st.reviews} review${st.reviews === 1 ? "" : "s"}` : "No reviews yet" },
  ];
  // Prices as the admin set them; the fixed list is only shown until they load.
  const site = useApi<{ prices: { verified: number; featured: number } }>("/settings");
  const priceOf = (p: (typeof vendorPlans)[number]) =>
    p.name === "Basic" || !site.data ? p.price : pkr(p.name === "Verified" ? site.data.prices.verified : site.data.prices.featured);
  const current = vendorPlans.find((p) => p.name === plan)!;
  const nextPlan = vendorPlans.find((p) => rank[p.name] === rank[plan] + 1);

  return (
    <div className="mx-auto max-w-[1180px] space-y-4">
      {/* Phones: the app home, a greeting and the everyday actions as big buttons */}
      <div className="lg:hidden">
        <AppHero photo={images.howVendor} focus="object-[86%_30%]" className="-mx-4 -mt-4 md:-mx-6">
          <Greeting className="max-w-[62%] text-[24px] leading-tight text-white" />
          <p className="mt-1 max-w-[60%] truncate text-[14px] text-white/80">{d.business || "Your KaamSet business"}</p>
          <Link href="/vendor/plan" className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[13px] font-bold">
            <Crown className="size-3.5 text-[#86efac]" /> {plan} plan <ChevronRight className="size-3.5" />
          </Link>
        </AppHero>
        <nav aria-label="Shortcuts" className={cn(liftedCard, "grid grid-cols-4 py-3")}>
          {quickActions.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className="flex flex-col items-center gap-1.5 text-center active:opacity-70">
              <span className="grid size-11 place-items-center rounded-2xl bg-mint text-primary"><Icon className="size-5" /></span>
              <span className="text-[12px] font-semibold leading-tight text-ink">{label}</span>
            </Link>
          ))}
        </nav>
      </div>

      {/* Welcome */}
      <div className="hidden flex-col gap-3 sm:flex-row sm:items-center sm:justify-between lg:flex">
        <div>
          <Greeting />
          <p className="text-[14px] text-ink/80">
            {[d.business, d.memberSince && `Member since ${memberSince(d.memberSince)}`].filter(Boolean).join(" · ") || "Welcome to your vendor portal"}
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/vendor/profile" className="inline-flex h-9 items-center gap-1.5 rounded-lg border-2 border-line bg-white px-3 text-[14px] font-semibold text-ink transition hover:border-primary hover:text-primary">
            <UserRound className="size-4" /> Edit Profile
          </Link>
          <Link href="/vendor/services" className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3 text-[14px] font-semibold text-white transition hover:bg-primary-hover">
            <Plus className="size-4" /> Add Service
          </Link>
        </div>
      </div>

      {/* Setup progress */}
      {done < setupSteps.length && (
      <section className="rounded-2xl bg-forest p-4 text-white md:p-5">
        <div className="flex flex-wrap items-center gap-4">
          <Ring percent={percent} />
          <div className="min-w-[180px] flex-1">
            <h2 className="text-[18px] font-extrabold leading-tight tracking-tight sm:text-[20px]">Finish Setting Up Your Profile</h2>
            <p className="text-[14px] text-white/90">
              {done} of {setupSteps.length} steps done. Complete profiles get more customer requests.
            </p>
          </div>
          {next && (
            <Link href={next.href} className="inline-flex h-10 w-full shrink-0 items-center justify-center gap-1.5 rounded-lg bg-white px-5 sm:w-auto text-[14px] font-bold text-forest transition hover:bg-mint">
              Continue <ArrowRight className="size-4" />
            </Link>
          )}
        </div>
        <ol className="mt-4 flex flex-wrap gap-2 max-sm:hidden">
          {setupSteps.map((s, i) => (
            <li key={s.label}>
              <Link
                href={s.href}
                className={cn(
                  "flex h-10 items-center gap-2 whitespace-nowrap rounded-lg border px-3 text-[14px] font-semibold transition",
                  s.done ? "border-white/10 bg-white/10 text-white/90" : "border-white/25 bg-white/15 text-white hover:bg-white/25",
                )}
              >
                <span className={cn("grid size-6 shrink-0 place-items-center rounded-full text-[12px] font-bold", s.done ? "bg-brand text-forest" : "border-2 border-white/60")}>
                  {s.done ? <Check className="size-3.5" strokeWidth={3} /> : i + 1}
                </span>
                {s.label}
              </Link>
            </li>
          ))}
        </ol>
      </section>
      )}

      {/* Stats */}
      <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {vendorStats.map((s, i) => {
          const Icon = statIcons[i]!;
          return (
            <div key={s.label} className={cn(card, "p-3 sm:p-4")}>
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-bold text-ink sm:text-[14px]">{s.label}</span>
                <span className="grid size-7 place-items-center rounded-lg bg-mint text-primary">
                  <Icon className="size-3.5" />
                </span>
              </div>
              <p className="mt-2 text-[24px] font-extrabold sm:text-[26px] leading-none text-ink">{s.value}</p>
              <p className="mt-1.5 truncate text-[12px] text-ink/80">{s.note}</p>
            </div>
          );
        })}
      </section>

      {/* Phones: customer needs are where new work comes from */}
      <div className="lg:hidden">
        <PhotoBanner href="/vendor/jobs" eyebrow="New work near you" title="See what customers need" cta="Find work" photo={images.howCustomer} />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
        {/* Services */}
        <section className={card}>
          <div className="flex items-center justify-between gap-3 border-b-2 border-line px-4 py-3">
            <div className="min-w-0">
              <h2 className="text-[19px] font-extrabold tracking-tight text-ink">Your Services</h2>
              <p className="text-[13px] text-ink/80">Our team checks each new service before it goes live.</p>
            </div>
            <Link href="/vendor/services" className="inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap text-[14px] font-semibold text-primary hover:underline">
              See all <ChevronRight className="size-4" />
            </Link>
          </div>
          <table className="w-full text-left text-[14px]">
            <thead>
              <tr className="text-[12px] uppercase tracking-wide text-ink/80">
                <th className="px-4 py-2 font-semibold">Service</th>
                <th className="hidden px-4 py-2 font-semibold sm:table-cell">Updated</th>
                <th className="px-4 py-2 text-right font-semibold">Status</th>
              </tr>
            </thead>
            <tbody>
              {d.services.length === 0 && (
                <tr className="border-t border-line">
                  <td colSpan={3} className="px-4 py-6 text-center text-[14px] text-ink/75">No services yet. Add your first one.</td>
                </tr>
              )}
              {d.services.map((s) => (
                <tr key={s.id} className="border-t border-line">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-ink">{s.title}</p>
                    <p className="text-[13px] text-ink/80">{s.category}</p>
                  </td>
                  <td className="hidden px-4 py-3 text-ink/80 sm:table-cell">{dayLabel(s.updatedAt)}</td>
                  <td className="px-4 py-3 text-right">
                    <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-semibold", statusTone[statusLabel[s.status]])}>
                      <span className="size-1.5 rounded-full bg-current" /> {statusLabel[s.status]}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Link href="/vendor/services" className="flex items-center justify-center gap-1.5 border-t border-dashed border-line py-3 text-[14px] font-semibold text-primary transition hover:bg-mint/60">
            <Plus className="size-4" /> Add another service
          </Link>
        </section>

        {/* Plan */}
        <section className={cn(card, "flex flex-col p-4")}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[14px] font-bold text-ink">Your plan</p>
              <p className="text-[20px] font-extrabold text-ink">{plan}</p>
            </div>
            <span className="rounded-full bg-mint px-2.5 py-0.5 text-[12px] font-semibold text-primary">{current.name === "Basic" ? "Free" : `${priceOf(current)} / month`}</span>
          </div>
          <ul className="mt-3 space-y-2 border-t border-line pt-3">
            {planPerks.map((p) => (
              <li key={p.label} className={cn("flex items-center gap-2 text-[14px]", rank[p.plan] <= rank[plan] ? "font-semibold text-ink" : "text-ink/85")}>
                {rank[p.plan] <= rank[plan] ? <Check className="size-4 shrink-0 text-primary" strokeWidth={2.5} /> : <Lock className="size-3.5 shrink-0 text-ink/60" />}
                <span className="flex-1">{p.label}</span>
                {rank[p.plan] > rank[plan] && <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-semibold text-ink/80">{p.plan}</span>}
              </li>
            ))}
          </ul>
          {nextPlan ? (
            <>
              <div className="mt-4 rounded-lg bg-mint p-3">
                <p className="flex items-center gap-1.5 text-[14px] font-bold text-ink">
                  <Crown className="size-4 text-primary" /> {nextPlan.name} · {priceOf(nextPlan)} / month
                </p>
                <p className="mt-0.5 text-[13px] text-ink/80">
                  {nextPlan.name === "Verified" ? "Get checked, earn trust badges and get unlimited requests." : "Show at the top of search and on the home page."} Our team activates it, no online payment.
                </p>
              </div>
              <Link href="/vendor/plan" className="mt-3 inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-primary text-[14px] font-bold text-white transition hover:bg-primary-hover">
                Request Upgrade <ArrowRight className="size-4" />
              </Link>
            </>
          ) : (
            <Link href="/vendor/plan" className="mt-4 text-[14px] font-bold text-primary hover:underline">See your plan</Link>
          )}
        </section>
      </div>
    </div>
  );
}

/** Progress ring for profile setup. */
function Ring({ percent }: { percent: number }) {
  const r = 22;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative size-14 shrink-0">
      <svg viewBox="0 0 56 56" className="size-14 -rotate-90" aria-hidden>
        <circle cx="28" cy="28" r={r} fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="5" />
        <circle cx="28" cy="28" r={r} fill="none" stroke="#22C55E" strokeWidth="5" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - percent / 100)} />
      </svg>
      <span className="absolute inset-0 grid place-items-center text-[14px] font-extrabold">{percent}%</span>
    </div>
  );
}
