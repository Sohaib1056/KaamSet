"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { MapPin, Search } from "lucide-react";
import { Dropdown } from "@/components/dropdown";
import { buttonClass } from "./ui";
import { cn } from "@/lib/utils";

/** `cities`: city names from the API, live ones first. */
export function SearchBar({ cities, className, placeholder = "What do you need?" }: { cities: string[]; className?: string; placeholder?: string }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [city, setCity] = useState(cities[0] ?? "Gujranwala");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams({ city });
    if (q.trim()) params.set("q", q.trim());
    router.push(`/vendors?${params}`);
  }

  return (
    <form
      onSubmit={submit}
      role="search"
      className={cn(
        "flex w-full flex-col gap-2 rounded-2xl border border-line bg-white p-2 shadow-[0_16px_40px_-18px_rgba(17,43,32,0.28)] sm:flex-row sm:items-center sm:gap-0 sm:p-2.5",
        className,
      )}
    >
      <label className="flex h-12 min-w-0 flex-1 items-center gap-3 px-3 sm:h-14">
        <Search className="size-5 shrink-0 text-muted" aria-hidden />
        <span className="sr-only">Service</span>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={placeholder}
          className="w-full bg-transparent text-base text-ink outline-none placeholder:text-muted"
        />
      </label>
      <Dropdown
        variant="bare"
        aria-label="City"
        align="right"
        icon={<MapPin className="size-5 text-ink" />}
        className="h-12 border-t border-line px-2 sm:h-14 sm:w-44 sm:border-l sm:border-t-0"
        value={city}
        onChange={setCity}
        options={cities}
      />
      <button type="submit" className={buttonClass({ className: "w-full sm:h-14 sm:w-auto sm:px-8" })}>
        Search
      </button>
    </form>
  );
}
