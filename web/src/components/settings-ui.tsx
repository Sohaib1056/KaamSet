"use client";

import { cn } from "@/lib/utils";

/** On/off switch used on settings pages. */
export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={cn("relative h-6 w-11 shrink-0 rounded-full transition", on ? "bg-primary" : "bg-gray-300")}
    >
      <span className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow transition-all", on ? "left-[22px]" : "left-0.5")} />
    </button>
  );
}

/** One row with a title, a short help line and a control on the right. */
export function SettingRow({ title, text, children }: { title: string; text?: string; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-3 py-3">
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-bold text-ink">{title}</span>
        {text && <span className="block text-[13px] text-ink/80">{text}</span>}
      </span>
      {children}
    </li>
  );
}

export const settingInput = "h-10 w-full rounded-lg border-2 border-line bg-white px-3 text-[14px] text-ink outline-none focus:border-primary";
