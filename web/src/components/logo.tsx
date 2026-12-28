import Link from "next/link";
import { cn } from "@/lib/utils";

/** KaamSet mark: a white K inside a green location pin (per brand guide). */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 48" className={cn("h-9 w-auto", className)} aria-hidden>
      <path
        d="M20 0C9 0 0 8.8 0 19.7 0 33.5 17 46.2 18.4 47.3a2.6 2.6 0 0 0 3.2 0C23 46.2 40 33.5 40 19.7 40 8.8 31 0 20 0Z"
        fill="#22C55E"
      />
      <path d="M14.5 10.5h4.6v7.6l6.6-7.6h5.6l-7.4 8.2 7.8 10.8h-5.6l-5.4-7.7-1.6 1.8v5.9h-4.6V10.5Z" fill="#fff" />
    </svg>
  );
}

export function Logo({ light = false, className }: { light?: boolean; className?: string }) {
  return (
    <Link href="/" className={cn("inline-flex items-center gap-2 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-4", className)} aria-label="KaamSet home">
      <LogoMark />
      <span className={cn("text-[22px] font-extrabold tracking-tight", light ? "text-white" : "text-ink")}>KaamSet</span>
    </Link>
  );
}
