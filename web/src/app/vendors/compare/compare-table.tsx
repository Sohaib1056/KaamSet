"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Check, Minus, Plus, Star, Trophy, X } from "lucide-react";
import { cardClass } from "@/components/green-hero";
import { Verified } from "@/components/ui";
import { priceLabel, type Category, type Vendor } from "@/lib/data";
import { cn, unsplash } from "@/lib/utils";
import { signUpTo, useSession } from "@/lib/session";
import { Photo } from "@/components/photo";

const allChecks = ["Phone verified", "CNIC verified", "Business verified", "Skills checked"];

type Row = {
  label: string;
  value: (v: Vendor) => React.ReactNode;
  /** Higher is better: the best professional gets a "Best" tag. */
  score?: (v: Vendor) => number;
};

const rows: Row[] = [
  { label: "Rating", value: (v) => <span className="inline-flex items-center gap-1"><Star className="size-4 fill-amber-400 text-amber-400" /> {v.rating.toFixed(1)}</span>, score: (v) => v.rating },
  { label: "Reviews", value: (v) => v.reviews, score: (v) => v.reviews },
  { label: "Jobs done", value: (v) => v.jobs, score: (v) => v.jobs },
  { label: "Experience", value: (v) => `${v.experience} years`, score: (v) => v.experience },
  { label: "Price level", value: (v) => priceLabel[v.priceLevel] },
  { label: "Replies in", value: (v) => v.replyTime },
  {
    label: "Today",
    value: (v) =>
      v.available ? (
        <span className="inline-flex items-center gap-1.5 font-semibold text-primary"><span className="size-2 rounded-full bg-brand" /> Available</span>
      ) : (
        <span className="inline-flex items-center gap-1.5 font-semibold text-amber-700"><span className="size-2 rounded-full bg-warning" /> Busy</span>
      ),
  },
  { label: "Area", value: (v) => `${v.area}, ${v.city}` },
  { label: "Working hours", value: (v) => v.workDays },
  {
    label: "Checks",
    value: (v) => (
      <ul className="space-y-1">
        {allChecks.map((c) => {
          const ok = v.checks.includes(c);
          return (
            <li key={c} className={cn("flex items-center gap-1.5 text-[13px]", ok ? "font-semibold text-ink" : "text-ink/60")}>
              {ok ? <Check className="size-4 text-primary" strokeWidth={2.5} /> : <Minus className="size-4 text-ink/40" />} {c}
            </li>
          );
        })}
      </ul>
    ),
  },
  {
    label: "Services",
    value: (v) => (
      <ul className="space-y-1">
        {v.services.map((s) => (
          <li key={s.id}>
            <Link href={`/vendors/${v.id}/services/${s.id}`} className="text-[13px] font-semibold text-primary hover:underline">
              {s.title}
            </Link>
          </li>
        ))}
      </ul>
    ),
  },
];

export function CompareTable({ vendors, categories }: { vendors: Vendor[]; categories: Category[] }) {
  const params = useSearchParams();
  const router = useRouter();
  const { session } = useSession();
  const ids = (params.get("ids") ?? "").split(",").filter(Boolean);
  const list = ids.map((id) => vendors.find((v) => v.id === id)).filter((v): v is Vendor => !!v).slice(0, 3);

  const remove = (id: string) => {
    const rest = list.filter((v) => v.id !== id).map((v) => v.id);
    router.replace(rest.length ? `/vendors/compare?ids=${rest.join(",")}` : "/vendors", { scroll: false });
  };

  if (list.length < 2) {
    return (
      <div className={cn(cardClass, "mx-auto max-w-lg p-8 text-center")}>
        <h2 className="text-[22px] font-extrabold text-ink">Choose Professionals to Compare</h2>
        <p className="mt-1 text-ink/80">Tick Compare on 2 or 3 professionals in the search results.</p>
        <Link href="/vendors" className="mt-5 inline-flex h-12 items-center gap-2 rounded-xl bg-primary px-6 font-bold text-white hover:bg-primary-hover">
          <ArrowLeft className="size-4" /> Find Professionals
        </Link>
      </div>
    );
  }

  const best = (r: Row) => {
    if (!r.score) return null;
    const top = Math.max(...list.map(r.score));
    const winners = list.filter((v) => r.score!(v) === top);
    return winners.length === list.length ? null : winners.map((v) => v.id);
  };

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-3">
        <Link href="/vendors" className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-ink/80 hover:text-primary">
          <ArrowLeft className="size-4" /> Back to results
        </Link>
        {list.length < 3 && (
          <Link href="/vendors" className="inline-flex h-10 items-center gap-1.5 rounded-lg border-2 border-line px-3 text-[14px] font-semibold text-ink hover:border-primary hover:text-primary">
            <Plus className="size-4" /> Add One More
          </Link>
        )}
      </div>

      <div className={cn(cardClass, "overflow-x-auto")}>
        <table className="w-full min-w-[680px] table-fixed border-collapse text-left text-[14px]">
          <colgroup>
            <col className="w-[150px]" />
            {list.map((v) => (
              <col key={v.id} />
            ))}
          </colgroup>
          <thead>
            <tr>
              <th className="p-4" />
              {list.map((v) => (
                <th key={v.id} className="border-l-2 border-line p-4 align-top font-normal">
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => remove(v.id)}
                      aria-label={`Remove ${v.name}`}
                      className="absolute -right-1 -top-1 grid size-8 place-items-center rounded-full text-ink/60 hover:bg-gray-100 hover:text-ink"
                    >
                      <X className="size-4" />
                    </button>
                    <div className="relative size-16 overflow-hidden rounded-2xl bg-mint">
                      <Photo src={unsplash(v.photo, 200)} alt={v.name} fill sizes="64px" className="object-cover" />
                    </div>
                    <Link href={`/vendors/${v.id}`} className="mt-3 flex items-center gap-1 text-[17px] font-extrabold text-ink hover:text-primary">
                      {v.name} {v.checks.length > 1 && <Verified />}
                    </Link>
                    <p className="text-[13px] text-ink/80">
                      {v.trade} · {categories.find((c) => c.slug === v.category)?.name}
                    </p>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const winners = best(r);
              return (
                <tr key={r.label} className="border-t-2 border-line">
                  <th scope="row" className="bg-gray-50/70 p-4 align-top text-[13px] font-bold uppercase tracking-wide text-ink/75">
                    {r.label}
                  </th>
                  {list.map((v) => (
                    <td key={v.id} className={cn("border-l-2 border-line p-4 align-top text-ink", winners?.includes(v.id) && "bg-mint/60")}>
                      <div className="flex flex-wrap items-center gap-2">
                        {r.value(v)}
                        {winners?.includes(v.id) && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[11px] font-bold text-white">
                            <Trophy className="size-3" /> Best
                          </span>
                        )}
                      </div>
                    </td>
                  ))}
                </tr>
              );
            })}
            <tr className="border-t-2 border-line">
              <td className="p-4" />
              {list.map((v) => (
                <td key={v.id} className="border-l-2 border-line p-4">
                  <div className="grid gap-2">
                    <Link
                      href={session ? `/dashboard/book/${v.id}` : signUpTo(`/dashboard/book/${v.id}`)}
                      className="inline-flex h-11 items-center justify-center rounded-xl bg-primary px-4 text-[14px] font-bold text-white hover:bg-primary-hover"
                    >
                      {session ? "Book a Visit" : "Sign Up to Book"}
                    </Link>
                    <Link href={`/vendors/${v.id}`} className="inline-flex h-11 items-center justify-center rounded-xl border-2 border-line px-4 text-[14px] font-semibold text-ink hover:border-primary hover:text-primary">
                      View Profile
                    </Link>
                  </div>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-center text-[13px] text-ink/80">Price levels are a guide. You agree the final price with the professional before work starts.</p>
    </>
  );
}
