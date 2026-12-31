import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { listCategories, listCities } from "@/lib/catalog";
import { PostJobForm } from "./post-job-form";

/** Signed-in only: the sign-in check runs in the browser, so Next cannot prerender this page to validate it. */
export const instant = false;

export const metadata: Metadata = { title: "Post Your Need" };

export default async function PortalPostJobPage() {
  const [categories, cities] = await Promise.all([listCategories(), listCities()]);
  const areas = cities.filter((c) => c.live).flatMap((c) => c.areas);
  return (
    <div className="mx-auto max-w-[1180px]">
      <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-ink/80 hover:text-primary max-lg:hidden">
        <ArrowLeft className="size-4" /> Back to home
      </Link>
      <div className="mt-4 grid gap-4 max-lg:mt-0 xl:grid-cols-[1fr_320px]">
        <div>
          <h2 className="text-[26px] font-extrabold leading-tight tracking-tight text-ink max-lg:sr-only">Post Your Need</h2>
          <p className="mt-0.5 text-[14px] text-ink/80 max-lg:text-[13px] max-lg:text-ink/65">Describe the work. Professionals near you will send offers.</p>
          <div className="mt-6 max-lg:mt-3">
            <PostJobForm categories={categories} areas={areas} />
          </div>
        </div>
        <aside className="h-fit rounded-2xl border-2 border-primary/20 bg-mint p-5 xl:sticky xl:top-20">
          <p className="font-bold text-ink">What happens next</p>
          <ol className="mt-4 space-y-4">
            {[
              ["Professionals reply", "They send their price and start date."],
              ["Compare and chat", "Check ratings and ask questions in chat."],
              ["Hire and pay cash", "Choose one professional. Pay after the work is done."],
            ].map(([t, d], i) => (
              <li key={t} className="flex gap-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-sm font-bold text-white">{i + 1}</span>
                <span>
                  <span className="block font-semibold text-ink">{t}</span>
                  <span className="text-sm text-muted">{d}</span>
                </span>
              </li>
            ))}
          </ol>
        </aside>
      </div>
    </div>
  );
}
