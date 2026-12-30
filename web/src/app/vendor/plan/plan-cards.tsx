"use client";

import { useState } from "react";
import { Check, CircleCheck, Clock, Loader2, X } from "lucide-react";
import { ApiError } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { PlanName, vendorPlans } from "@/lib/vendor-portal";
import { primaryBtn } from "@/components/portal-ui";

const rank: Record<PlanName, number> = { Basic: 0, Verified: 1, Featured: 2 };

type Props = {
  plans: typeof vendorPlans;
  current: PlanName;
  /** Plans already asked for and waiting for our team. */
  requested: PlanName[];
  onRequest: (plan: "Verified" | "Featured") => Promise<void>;
};

export function PlanCards({ plans, current, requested, onRequest }: Props) {
  const [justSent, setJustSent] = useState<PlanName | null>(null);
  const [busy, setBusy] = useState<PlanName | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function send(name: "Verified" | "Featured") {
    setBusy(name);
    setError(null);
    try {
      await onRequest(name);
      setJustSent(name);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not send the request. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      {error && (
        <p role="alert" className="rounded-2xl border-2 border-amber-200 bg-warning-soft px-4 py-3 text-[14px] font-medium text-ink">
          {error}
        </p>
      )}
      {justSent && (
        <p role="status" className="flex items-start gap-2 rounded-2xl border-2 border-primary/30 bg-mint px-4 py-3 text-[14px] text-ink">
          <CircleCheck className="mt-0.5 size-5 shrink-0 text-primary" />
          <span>
            <b>Request sent for the {justSent} plan.</b> Our team will call you on your mobile number to activate it.
          </span>
        </p>
      )}

      {/* Phones: the plans side by side, to swipe */}
      <div className="grid gap-4 max-lg:-mx-4 max-lg:flex max-lg:snap-x max-lg:snap-mandatory max-lg:gap-3 max-lg:overflow-x-auto max-lg:scroll-px-4 max-lg:px-4 max-lg:pb-1 max-lg:pt-3 max-lg:[scrollbar-width:none] md:max-lg:-mx-6 md:max-lg:px-6 lg:grid-cols-3 max-lg:[&::-webkit-scrollbar]:hidden">
        {plans.map((p) => {
          const isCurrent = p.name === current;
          const isUpgrade = rank[p.name] > rank[current];
          return (
            <section
              key={p.name}
              className={cn(
                "relative flex flex-col rounded-2xl border-2 bg-white p-5 shadow-[0_10px_26px_-16px_rgba(17,43,32,0.45)] max-lg:w-[84%] max-lg:max-w-[340px] max-lg:shrink-0 max-lg:snap-start",
                p.highlight ? "border-primary" : "border-primary/20",
              )}
            >
              {p.highlight && (
                <span className="absolute -top-3 left-5 rounded-full bg-primary px-3 py-0.5 text-[12px] font-bold text-white">Most popular</span>
              )}
              <div className="flex items-center justify-between">
                <h3 className="text-[20px] font-extrabold tracking-tight text-ink">{p.name}</h3>
                {isCurrent && <span className="rounded-full bg-mint px-2.5 py-0.5 text-[12px] font-bold text-primary">Your plan</span>}
              </div>
              <p className="mt-2 text-ink">
                <span className="text-[28px] font-extrabold">{p.price}</span> <span className="text-[14px] text-ink/80">{p.note}</span>
              </p>
              <ul className="mt-4 flex-1 space-y-2 border-t-2 border-line pt-4">
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-[14px] text-ink">
                    <Check className="mt-0.5 size-4 shrink-0 text-primary" strokeWidth={2.5} /> {f}
                  </li>
                ))}
                {p.missing.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-[14px] text-ink/75">
                    <X className="mt-0.5 size-4 shrink-0 text-red-500" strokeWidth={2.5} /> {f}
                  </li>
                ))}
              </ul>
              <div className="mt-5">
                {isCurrent ? (
                  <p className="flex h-10 items-center justify-center rounded-lg bg-gray-100 text-[14px] font-bold text-ink/80">Current plan</p>
                ) : requested.includes(p.name) ? (
                  <p className="flex h-10 items-center justify-center gap-1.5 rounded-lg bg-sky-50 text-[14px] font-bold text-sky-700">
                    <Clock className="size-4" /> Request sent
                  </p>
                ) : isUpgrade ? (
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={() => void send(p.name as "Verified" | "Featured")}
                    className={cn(primaryBtn, "w-full disabled:opacity-60", !p.highlight && "bg-forest hover:bg-ink")}
                  >
                    {busy === p.name && <Loader2 className="size-4 animate-spin" />} Request {p.name}
                  </button>
                ) : (
                  <p className="flex h-10 items-center justify-center text-[13px] text-ink/70">Contact our team to switch</p>
                )}
              </div>
            </section>
          );
        })}
      </div>
      <p className="text-center text-[13px] text-ink/80">
        <span className="lg:hidden">Swipe to see every plan. </span>No online payment. Prices may change.
      </p>
    </>
  );
}
