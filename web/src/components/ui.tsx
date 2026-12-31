import Link from "next/link";
import { Star, Check, Clock, LoaderCircle, CircleX, Hourglass, BadgeCheck } from "lucide-react";
import { cn, plural } from "@/lib/utils";
import type { JobStatus } from "@/lib/data";

type ButtonProps = {
  variant?: "primary" | "outline" | "ghost" | "danger" | "decline" | "white";
  size?: "md" | "lg" | "sm";
  className?: string;
  children: React.ReactNode;
};

const variants = {
  primary: "bg-primary text-white hover:bg-primary-hover shadow-sm shadow-primary/20",
  outline: "border border-line bg-white text-ink hover:border-primary hover:text-primary",
  ghost: "text-ink hover:bg-mint",
  danger: "bg-danger text-white hover:bg-red-700",
  decline: "bg-danger-soft text-danger hover:bg-red-200",
  white: "bg-white text-primary hover:bg-mint",
};
const sizes = {
  sm: "h-10 px-4 text-sm",
  md: "h-12 px-5 text-base",
  lg: "h-14 px-7 text-base",
};

export function buttonClass({ variant = "primary", size = "md", className }: Omit<ButtonProps, "children">) {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60 cursor-pointer whitespace-nowrap",
    variants[variant],
    sizes[size],
    className,
  );
}

export function Button({ variant, size, className, children, ...rest }: ButtonProps & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button className={buttonClass({ variant, size, className })} {...rest}>
      {children}
    </button>
  );
}

export function ButtonLink({ href, variant, size, className, children }: ButtonProps & { href: string }) {
  return (
    <Link href={href} className={buttonClass({ variant, size, className })}>
      {children}
    </Link>
  );
}

export function Rating({ value, count, className }: { value: number; count?: number; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 text-sm", className)}>
      <Star className="size-4 fill-star text-star" aria-hidden />
      <span className="font-semibold text-ink">{value.toFixed(1)}</span>
      {count !== undefined && <span className="text-muted">({plural(count, "review")})</span>}
    </span>
  );
}

export function Verified({ className }: { className?: string }) {
  return <BadgeCheck className={cn("size-5 fill-brand text-white", className)} aria-label="Verified" />;
}

const statusStyles: Record<JobStatus, { cls: string; icon: React.ElementType }> = {
  Requested: { cls: "bg-warning-soft text-amber-800", icon: Hourglass },
  Confirmed: { cls: "bg-mint text-primary", icon: Check },
  "In progress": { cls: "bg-info-soft text-info", icon: LoaderCircle },
  Completed: { cls: "bg-gray-100 text-ink", icon: Check },
  Cancelled: { cls: "bg-danger-soft text-danger", icon: CircleX },
};

export function StatusBadge({ status }: { status: JobStatus }) {
  const s = statusStyles[status];
  const Icon = s.icon;
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm font-semibold", s.cls)}>
      <Icon className="size-4" aria-hidden />
      {status}
    </span>
  );
}

export function UrgentBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-warning-soft px-3 py-1 text-sm font-semibold text-amber-800">
      <Clock className="size-4 text-warning" aria-hidden /> Urgent
    </span>
  );
}

export function SectionHeader({
  title,
  subtitle,
  action,
  center,
}: {
  title: string;
  subtitle?: string;
  action?: { label: string; href: string };
  center?: boolean;
}) {
  return (
    <div className={cn("mb-8 flex flex-wrap items-end justify-between gap-4", center && "flex-col items-center text-center")}>
      <div className={cn(center && "max-w-2xl")}>
        <h2 className="text-2xl font-bold tracking-tight text-ink md:text-[32px] md:leading-tight">{title}</h2>
        {subtitle && <p className="mt-2 text-muted md:text-lg">{subtitle}</p>}
      </div>
      {action && (
        <Link href={action.href} className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
          {action.label} <span aria-hidden>↗</span>
        </Link>
      )}
    </div>
  );
}

export function PageHero({ title, subtitle, children }: { title: string; subtitle?: string; children?: React.ReactNode }) {
  return (
    <section className="bg-mint">
      <div className="container-page py-12 md:py-16">
        <h1 className="text-[28px] font-bold leading-tight tracking-tight md:text-5xl">{title}</h1>
        {subtitle && <p className="mt-3 max-w-2xl text-muted md:text-lg">{subtitle}</p>}
        {children}
      </div>
    </section>
  );
}

export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-ink">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-sm text-muted">{hint}</span>}
      {error && <span className="mt-1 block text-sm font-medium text-danger">{error}</span>}
    </label>
  );
}

export const inputClass =
  "h-12 w-full rounded-xl border border-line bg-white px-4 text-base text-ink placeholder:text-muted/70 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10";
