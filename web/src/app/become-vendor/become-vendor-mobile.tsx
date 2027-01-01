import Link from "next/link";
import { ArrowRight, Check, type LucideIcon } from "lucide-react";
import { AppHero, liftedCard, Rail, SectionTitle } from "@/components/app-home";
import { AppPromises, AppRows, AppSteps, StickyAction } from "@/components/app-screens";
import { cn } from "@/lib/utils";

type Item = { icon: LucideIcon; title: string; text?: string };
type Plan = { name: string; price: string; note: string; features: string[]; highlight: boolean };

/** Become a Vendor on phones, laid out like an app screen. Tablets and laptops show the website page. */
export function BecomeVendorMobile({
  join,
  promises,
  benefits,
  steps,
  levels,
  plans,
}: {
  join: string;
  promises: Item[];
  benefits: Item[];
  steps: Item[];
  levels: Item[];
  plans: Plan[];
}) {
  return (
    <div className="bg-[#f4f6f5] pb-24 md:hidden">
      <AppHero photo="/images/bv-hero.jpg" focus="object-[50%_22%]">
        <p className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#86efac]">For professionals</p>
        <h1 className="mt-2 max-w-[62%] text-[25px] font-extrabold leading-[1.15] tracking-tight">Get more customers near you</h1>
        <p className="mt-2 max-w-[62%] text-[13px] leading-snug text-white/80">Free profile. Work from people in your area.</p>
      </AppHero>

      <section className={cn(liftedCard, "mx-4 overflow-hidden")}>
        <AppPromises items={promises} />
      </section>

      <div className="space-y-6 px-4 pt-6">
        <section>
          <SectionTitle title="Why join KaamSet" />
          <AppRows rows={benefits} />
        </section>

        <section>
          <SectionTitle title="Start in 4 steps" />
          <AppSteps steps={steps} />
        </section>

        <section>
          <SectionTitle title="Trust badges" />
          <p className="-mt-2 mb-3 text-[13px] text-ink/65">Four checks, included in paid plans.</p>
          <AppRows rows={levels.map((l, i) => ({ ...l, badge: `Level ${i + 1}` }))} />
        </section>

        <section className="-mx-4">
          <div className="px-4">
            <SectionTitle title="Plans" />
          </div>
          <Rail>
            {plans.map((p) => (
              <div
                key={p.name}
                className={cn(
                  "relative flex w-[78%] shrink-0 snap-start flex-col rounded-2xl p-4",
                  p.highlight ? "bg-forest text-white" : "border border-line bg-white text-ink",
                )}
              >
                {p.highlight && <span className="absolute right-3 top-3 rounded-full bg-brand px-2 py-0.5 text-[11px] font-bold text-forest">Most popular</span>}
                <p className="text-[15px] font-bold">{p.name}</p>
                <p className="mt-1">
                  <span className="text-[24px] font-extrabold">{p.price}</span>{" "}
                  <span className={cn("text-[12px]", p.highlight ? "text-white/70" : "text-ink/55")}>{p.note}</span>
                </p>
                <ul className="mt-3 flex-1 space-y-1.5">
                  {p.features.slice(0, 5).map((f) => (
                    <li key={f} className="flex items-start gap-2 text-[13px] leading-snug">
                      <Check className={cn("mt-0.5 size-3.5 shrink-0", p.highlight ? "text-brand" : "text-primary")} strokeWidth={3} aria-hidden />
                      {f}
                    </li>
                  ))}
                </ul>
                <Link
                  href={`${join}&plan=${p.name.toLowerCase()}`}
                  className={cn(
                    "mt-4 flex h-11 items-center justify-center rounded-xl text-[14px] font-bold",
                    p.highlight ? "bg-white text-ink" : "border-2 border-primary text-primary",
                  )}
                >
                  {p.price === "Free" ? "Register free" : `Choose ${p.name}`}
                </Link>
              </div>
            ))}
          </Rail>
          <p className="mt-3 px-4 text-[12px] text-ink/55">Our team activates paid plans. No online payment needed.</p>
        </section>
      </div>

      <StickyAction>
        <Link href={join} className="flex h-12 items-center justify-center gap-2 rounded-xl bg-primary text-[15px] font-bold text-white active:bg-primary-hover">
          Create free profile <ArrowRight className="size-4" />
        </Link>
      </StickyAction>
    </div>
  );
}
