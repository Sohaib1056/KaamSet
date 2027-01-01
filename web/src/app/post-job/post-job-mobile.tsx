import type { LucideIcon } from "lucide-react";
import { BadgeCheck } from "lucide-react";
import { AppHero, liftedCard, SectionTitle } from "@/components/app-home";
import { AppPromises, AppRows, AppSteps, StickyAction } from "@/components/app-screens";
import { cn } from "@/lib/utils";
import { PostJobCta } from "./post-job-cta";

type Item = { icon: LucideIcon; title: string; text?: string };

/** Post Your Need on phones, laid out like an app screen. Tablets and laptops show the website page. */
export function PostJobMobile({ reasons, steps, jobTypes }: { reasons: Item[]; steps: Item[]; jobTypes: Item[] }) {
  return (
    <div className="bg-[#f4f6f5] pb-24 md:hidden">
      <AppHero photo="/images/bigger-job.jpg" focus="object-[34%_30%]">
        <p className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#86efac]">For bigger work</p>
        <h1 className="mt-2 max-w-[60%] text-[25px] font-extrabold leading-[1.15] tracking-tight">Post your need, get prices</h1>
        <p className="mt-2 max-w-[60%] text-[13px] leading-snug text-white/80">Professionals near you reply with their price.</p>
      </AppHero>

      <section className={cn(liftedCard, "mx-4 overflow-hidden")}>
        <AppPromises items={reasons} />
      </section>

      <div className="space-y-6 px-4 pt-6">
        <section>
          <SectionTitle title="How it works" />
          <AppSteps steps={steps} />
          <p className="mt-3 flex items-center gap-2 text-[13px] text-ink/65">
            <BadgeCheck className="size-4 text-primary" aria-hidden /> Only checked professionals can reply.
          </p>
        </section>

        <section>
          <SectionTitle title="What can you post?" />
          <AppRows rows={jobTypes} />
        </section>
      </div>

      <StickyAction>
        <PostJobCta app />
      </StickyAction>
    </div>
  );
}
