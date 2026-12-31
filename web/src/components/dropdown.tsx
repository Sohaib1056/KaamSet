"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export type DropdownOption = { value: string; label: string };

type Props = {
  value: string;
  onChange: (value: string) => void;
  options: (DropdownOption | string)[];
  /** Small caption shown above the value, e.g. "Price". */
  caption?: string;
  /** Text shown when no option matches the value. */
  placeholder?: string;
  /** field: like a form input. pill: rounded filter. bare: no border, for use inside a bar. */
  variant?: "field" | "pill" | "bare";
  /** Highlight the trigger, e.g. when a filter is set. */
  active?: boolean;
  icon?: React.ReactNode;
  align?: "left" | "right";
  invalid?: boolean;
  className?: string;
  "aria-label"?: string;
};

/** A styled replacement for the native select, with keyboard support. */
export function Dropdown({
  value,
  onChange,
  options,
  caption,
  placeholder = "Select",
  variant = "field",
  active,
  icon,
  align = "left",
  invalid,
  className,
  ...rest
}: Props) {
  const opts = options.map((o) => (typeof o === "string" ? { value: o, label: o } : o));
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const id = useId();
  const current = opts.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  useEffect(() => {
    if (open) list.current?.children[hi]?.scrollIntoView({ block: "nearest" });
  }, [open, hi]);

  const openMenu = () => {
    setHi(Math.max(0, opts.findIndex((o) => o.value === value)));
    setOpen(true);
  };

  const pick = (v: string) => {
    onChange(v);
    setOpen(false);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        openMenu();
      }
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setHi((i) => Math.min(opts.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHi((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (opts[hi]) pick(opts[hi].value);
    } else if (e.key === "Tab") {
      setOpen(false);
    }
  };

  const trigger = cn(
    "flex w-full items-center gap-2.5 text-left text-ink outline-none transition",
    variant === "field" &&
      "h-12 rounded-xl border bg-white px-4 text-base focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/10",
    variant === "field" && (open ? "border-primary ring-4 ring-primary/10" : invalid ? "border-danger" : "border-line hover:border-primary/50"),
    variant === "pill" && "h-11 rounded-full border bg-white px-4 text-[15px] font-semibold focus-visible:ring-4 focus-visible:ring-primary/15",
    variant === "pill" && (active ? "border-primary bg-mint text-primary" : open ? "border-primary" : "border-line hover:border-primary/50"),
    variant === "bare" && "h-full rounded-xl px-1 text-base font-semibold focus-visible:ring-2 focus-visible:ring-primary/30",
    caption && variant === "field" && "h-[58px] py-2",
    caption && variant === "field" && active && "border-primary bg-mint/60",
  );

  return (
    <div ref={root} className={cn("relative", className)}>
      <button
        type="button"
        className={trigger}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={onKey}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={id}
        aria-label={rest["aria-label"] ?? caption}
      >
        {icon && <span className="shrink-0 text-primary">{icon}</span>}
        <span className="min-w-0 flex-1">
          {caption && <span className="block text-[11px] font-bold uppercase tracking-[0.1em] text-muted">{caption}</span>}
          <span className={cn("block truncate", caption && "text-[15px] font-semibold", !current && "text-muted/80")}>
            {current?.label ?? placeholder}
          </span>
        </span>
        <ChevronDown
          className={cn("size-4 shrink-0 text-muted transition-transform duration-200", open && "rotate-180 text-primary")}
          aria-hidden
        />
      </button>

      {open && (
        <ul
          ref={list}
          id={id}
          role="listbox"
          className={cn(
            "absolute z-50 mt-2 max-h-72 min-w-full overflow-auto rounded-2xl border border-line bg-white p-1.5 shadow-[0_20px_45px_-15px_rgba(17,43,32,0.3)]",
            align === "right" ? "right-0" : "left-0",
            "w-max max-w-[min(20rem,calc(100vw-2rem))]",
          )}
        >
          {opts.map((o, i) => {
            const selected = o.value === value;
            return (
              <li
                key={o.value}
                role="option"
                aria-selected={selected}
                onMouseEnter={() => setHi(i)}
                onMouseDown={(e) => e.preventDefault()}
                // preventDefault: inside a <label>, the click would otherwise reach the button and open the list again.
                onClick={(e) => {
                  e.preventDefault();
                  pick(o.value);
                }}
                className={cn(
                  "flex cursor-pointer items-center justify-between gap-6 rounded-xl px-3 py-2.5 text-[15px] transition-colors",
                  selected ? "font-semibold text-primary" : "text-ink",
                  i === hi ? "bg-mint" : "",
                )}
              >
                {o.label}
                <Check className={cn("size-4 shrink-0", selected ? "text-primary" : "invisible")} aria-hidden />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
