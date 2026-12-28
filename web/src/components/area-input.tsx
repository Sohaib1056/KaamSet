"use client";

import { useId } from "react";
import { MapPin } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  value: string;
  onChange: (value: string) => void;
  /** The listed areas, offered as suggestions while typing. */
  areas: string[];
  invalid?: boolean;
  placeholder?: string;
  className?: string;
  "aria-label"?: string;
};

/** Pick an area from the list, or type one that is not on it yet: the API adds it to the city. */
export function AreaInput({ value, onChange, areas, invalid, placeholder = "Choose or write your area", className, ...rest }: Props) {
  const listId = useId();
  return (
    <div className="relative">
      <MapPin className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink/50" aria-hidden />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        list={listId}
        maxLength={60}
        autoComplete="off"
        placeholder={placeholder}
        aria-invalid={invalid || undefined}
        aria-label={rest["aria-label"]}
        className={cn(
          "h-11 w-full rounded-lg border-2 bg-white pr-3 pl-9 text-[15px] text-ink outline-none focus:border-primary",
          invalid ? "border-danger" : "border-line",
          className,
        )}
      />
      <datalist id={listId}>
        {areas.map((a) => (
          <option key={a} value={a} />
        ))}
      </datalist>
    </div>
  );
}

/** Same check as the API, so a bad name is caught before sending. Empty when the name is fine. */
export function areaProblem(name: string) {
  const n = name.trim();
  if (n.length < 2) return "Choose or write your area";
  if (!/^[\p{L}\p{N}][\p{L}\p{N} .'-]*$/u.test(n)) return "Use letters and numbers only in the area name";
  return "";
}
