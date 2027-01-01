import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Pieces for the phone screens of info pages (Become a Vendor, Post Your Need): short rows in cards, as in an app. */

type Row = { icon: LucideIcon; title: string; text?: string; badge?: string };

/** One card holding short rows: an icon, a title and a line under it. */
export function AppRows({ rows, className }: { rows: Row[]; className?: string }) {
  return (
    <ul className={cn("divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white", className)}>
      {rows.map(({ icon: Icon, title, text, badge }) => (
        <li key={title} className="flex items-center gap-3 px-4 py-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-mint text-primary">
            <Icon className="size-5" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-bold leading-tight text-ink">{title}</span>
            {text && <span className="mt-0.5 block text-[13px] leading-snug text-ink/65">{text}</span>}
          </span>
          {badge && <span className="shrink-0 rounded-full bg-primary px-2.5 py-1 text-[11px] font-bold text-white">{badge}</span>}
        </li>
      ))}
    </ul>
  );
}

/** Numbered steps joined by a line, in one card. */
export function AppSteps({ steps, className }: { steps: Row[]; className?: string }) {
  return (
    <ol className={cn("rounded-2xl border border-line bg-white px-4 py-2", className)}>
      {steps.map(({ title, text }, i) => (
        <li key={title} className="relative flex gap-3 py-2.5">
          {i < steps.length - 1 && <span className="absolute left-[15px] top-11 h-[calc(100%-36px)] w-0.5 bg-primary/20" aria-hidden />}
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-[14px] font-extrabold text-white">{i + 1}</span>
          <span className="min-w-0 pt-1">
            <span className="block text-[15px] font-bold leading-tight text-ink">{title}</span>
            {text && <span className="mt-0.5 block text-[13px] leading-snug text-ink/65">{text}</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}

/** Four short promises in a two by two grid, for the card lifted over the green top. */
export function AppPromises({ items }: { items: { icon: LucideIcon; title: string }[] }) {
  return (
    <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-line">
      {items.map(({ icon: Icon, title }) => (
        <li key={title} className="flex items-center gap-2 bg-white px-3 py-3">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-mint text-primary">
            <Icon className="size-4" aria-hidden />
          </span>
          <span className="text-[13px] font-bold leading-tight text-ink">{title}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * The main action, kept in reach just above the tab bar while the page scrolls. The page leaves room for it with
 * `pb-24`.
 */
export function StickyAction({ children }: { children: React.ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-[calc(63px+env(safe-area-inset-bottom))] z-30 border-t border-line bg-white/95 px-4 py-2.5 backdrop-blur md:hidden">
      {children}
    </div>
  );
}
