"use client";


import Link from "next/link";
import { Crown, Rocket } from "lucide-react";
import { LoadState, outlineBtn, PageHeader, portalCard } from "@/components/portal-ui";
import { api } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import { cn } from "@/lib/utils";
import { planName, pkr, type PlanOverview, type VendorProfile } from "@/lib/vendor-api";
import { vendorPlans } from "@/lib/vendor-portal";
import { PlanCards } from "./plan-cards";

const faqs = [
  { q: "How do I pay?", a: "There is no online payment. After you send a request, our team calls you and explains how to pay." },
  { q: "When does my plan start?", a: "As soon as our team activates it. You will see the new plan here." },
  { q: "Can I change or stop my plan?", a: "Yes. Contact our team any time to move to another plan or go back to Basic." },
];

const date = (iso: string, opts: Intl.DateTimeFormatOptions) => new Date(iso).toLocaleDateString("en-GB", opts);

export function PlanView() {
  const overview = useApi<PlanOverview>("/vendor/plan");
  const profile = useApi<VendorProfile>("/vendor/profile");
  if (!overview.data || !profile.data) {
    return <LoadState error={overview.error ?? profile.error} onRetry={() => { overview.reload(); profile.reload(); }} />;
  }
  const o = overview.data;
  const current = planName[o.plan];
  // Prices come from the site settings, so our team can change them without a new release.
  const plans = vendorPlans.map((p) => ({ ...p, price: p.name === "Basic" ? "Free" : pkr(o.prices[p.name === "Verified" ? "verified" : "featured"]) }));
  const requested = o.openRequests.flatMap((r) => (r.item === "boost" ? [] : [planName[r.item]]));

  async function request(name: "Verified" | "Featured") {
    overview.setData(await api<PlanOverview>("/vendor/plan/requests", { method: "POST", body: { item: name.toLowerCase() } }));
  }

  return (
    <div className="mx-auto max-w-[1180px] space-y-5">
      <div className="max-lg:hidden">
        <PageHeader title="My Plan" subtitle="Upgrade to get verified and reach more customers. Our team activates plans for you." />
      </div>

      {/* Phones: the current plan is the green top of the screen */}
      <section className={cn(portalCard, "flex flex-col gap-4 p-4 sm:flex-row sm:items-center md:p-5", "max-lg:-mx-4 max-lg:-mt-4 max-lg:flex-row max-lg:items-center max-lg:rounded-none max-lg:rounded-b-[28px] max-lg:border-0 max-lg:bg-forest max-lg:pb-6 max-lg:pt-5 max-lg:text-white max-lg:shadow-none md:max-lg:-mx-6")}>
        <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary text-white max-lg:bg-white/15 max-lg:text-[#86efac]">
          <Crown className="size-6" />
        </span>
        <div className="flex-1">
          <p className="text-[13px] font-bold uppercase tracking-wide text-ink/70 max-lg:text-[#86efac]">Current plan</p>
          <p className="text-[22px] font-extrabold tracking-tight text-ink max-lg:text-white">
            {current} <span className="text-[15px] font-semibold text-ink/80 max-lg:text-white/80">· {plans.find((p) => p.name === current)!.price}</span>
          </p>
          <p className="text-[14px] text-ink/80 max-lg:text-[13px] max-lg:text-white/75">
            {o.planUntil ? `Active until ${date(o.planUntil, { day: "numeric", month: "long", year: "numeric" })}` : null}
            {o.planUntil && profile.data.memberSince ? " · " : null}
            {profile.data.memberSince ? `Member since ${date(profile.data.memberSince, { month: "long", year: "numeric" })}` : null}
          </p>
        </div>
      </section>

      <PlanCards plans={plans} current={current} requested={requested} onRequest={request} />

      <div className="grid gap-4 lg:grid-cols-2">
        <section className={`${portalCard} p-4 md:p-5`}>
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-violet-50 text-violet-700">
              <Rocket className="size-5" />
            </span>
            <div className="flex-1">
              <h3 className="text-[18px] font-extrabold tracking-tight text-ink">Boost a Service</h3>
              <p className="text-[14px] text-ink/85">
                Show one service above others for 7 days. <b>{pkr(o.prices.boost)} / week</b>, with any plan.
              </p>
            </div>
          </div>
          <Link href="/vendor/services" className={`${outlineBtn} mt-4`}>
            Choose a Service to Boost
          </Link>
        </section>

        <section className={`${portalCard} p-4 md:p-5`}>
          <h3 className="text-[18px] font-extrabold tracking-tight text-ink">Questions</h3>
          <dl className="mt-2 divide-y-2 divide-line">
            {faqs.map((f) => (
              <div key={f.q} className="py-2.5">
                <dt className="text-[14px] font-bold text-ink">{f.q}</dt>
                <dd className="text-[14px] text-ink/80">{f.a}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </div>
  );
}
