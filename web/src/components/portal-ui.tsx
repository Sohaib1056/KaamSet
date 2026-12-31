import Link from "next/link";
import { Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ServiceStatus } from "@/lib/vendor-portal";

/** Shared building blocks for vendor portal pages. */
/** Phones: a list section loses its frame, its tabs become chips and each row becomes its own card, as in an app. */
export const appList = {
  section: "max-lg:border-0 max-lg:bg-transparent max-lg:shadow-none",
  tabs: "max-lg:border-0 max-lg:p-0 max-lg:pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
  tab: (on: boolean) => (on ? "max-lg:rounded-full max-lg:px-4" : "max-lg:rounded-full max-lg:border max-lg:border-line max-lg:bg-white max-lg:px-4"),
  rows: "max-lg:space-y-3 max-lg:divide-y-0 max-lg:[&>*]:overflow-hidden max-lg:[&>*]:rounded-2xl max-lg:[&>*]:border max-lg:[&>*]:border-line max-lg:[&>*]:bg-white max-lg:[&>*]:shadow-[0_8px_20px_-16px_rgba(17,43,32,0.5)]",
  empty: "max-lg:rounded-2xl max-lg:border max-lg:border-line max-lg:bg-white",
};

/** Phones get a thin grey border, as cards in an app. */
export const portalCard = "rounded-2xl border-2 border-primary/20 bg-white shadow-[0_10px_26px_-16px_rgba(17,43,32,0.45)] max-lg:border max-lg:border-line";

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-col gap-3 max-lg:mb-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {/* On phones the app bar above already shows the title. */}
        <h2 className="text-[26px] font-extrabold leading-tight tracking-tight text-ink max-lg:sr-only">{title}</h2>
        {subtitle && <p className="mt-0.5 text-[14px] text-ink/80 max-lg:text-[13px] max-lg:text-ink/65">{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2 max-sm:[&>*]:flex-1 max-sm:[&>*]:justify-center">{children}</div>}
    </div>
  );
}

export function CardTitle({ icon: Icon, title, subtitle }: { icon: typeof Lock; title: string; subtitle?: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-mint text-primary">
        <Icon className="size-[18px]" />
      </span>
      <div>
        <h3 className="text-[18px] font-extrabold tracking-tight text-ink">{title}</h3>
        {subtitle && <p className="text-[14px] text-ink/80">{subtitle}</p>}
      </div>
    </div>
  );
}

const tones: Record<ServiceStatus, string> = {
  Live: "bg-mint text-primary",
  "Under review": "bg-sky-50 text-sky-700",
  "Changes needed": "bg-warning-soft text-amber-800",
  Paused: "bg-gray-100 text-ink/80",
};

export function StatusPill({ status }: { status: ServiceStatus }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[12px] font-bold", tones[status])}>
      <span className="size-1.5 rounded-full bg-current" /> {status}
    </span>
  );
}

/** Note shown where a feature needs a paid plan. */
export function PlanLock({ plan, text }: { plan: string; text: string }) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border-2 border-amber-300 bg-warning-soft p-4 sm:flex-row sm:items-center">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-amber-700">
        <Lock className="size-5" />
      </span>
      <div className="flex-1">
        <p className="text-[15px] font-extrabold text-ink">Part of the {plan} plan</p>
        <p className="text-[14px] text-ink/80">{text}</p>
      </div>
      <Link href="/vendor/plan" className="inline-flex h-10 shrink-0 items-center justify-center rounded-lg bg-primary px-4 text-[14px] font-bold text-white transition hover:bg-primary-hover">
        See Plans
      </Link>
    </div>
  );
}

export const primaryBtn = "inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 text-[14px] font-bold text-white transition hover:bg-primary-hover";
export const outlineBtn =
  "inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border-2 border-line bg-white px-4 text-[14px] font-semibold text-ink transition hover:border-primary hover:text-primary";

/** Shown while a portal page loads its data, or when that failed. */
export function LoadState({ error, onRetry }: { error?: string | null; onRetry?: () => void }) {
  if (!error) {
    return (
      <div className="mx-auto flex max-w-[1180px] items-center justify-center gap-2 py-20 text-[15px] font-semibold text-ink/70" role="status">
        <span className="size-5 animate-spin rounded-full border-2 border-primary border-t-transparent" aria-hidden /> Loading…
      </div>
    );
  }
  return (
    <div className={cn(portalCard, "mx-auto max-w-lg p-6 text-center")} role="alert">
      <p className="text-[16px] font-bold text-ink">{error}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className={cn(primaryBtn, "mt-4")}>
          Try Again
        </button>
      )}
    </div>
  );
}
