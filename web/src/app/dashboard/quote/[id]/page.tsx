import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock, MapPin, Star } from "lucide-react";
import { Verified } from "@/components/ui";
import { LoadState } from "@/components/portal-ui";
import { findVendor } from "@/lib/catalog";
import { unsplash } from "@/lib/utils";
import { QuoteForm } from "./quote-form";
import { Photo } from "@/components/photo";

/** Signed-in only: the sign-in check runs in the browser, so Next cannot prerender this page to validate it. */
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/dashboard/quote/[id]">): Promise<Metadata> {
  const { id } = await params;
  const v = await findVendor(id);
  return { title: v ? `Get a quotation from ${v.name}` : "Get a quotation" };
}

export default async function QuotePage({ params }: PageProps<"/dashboard/quote/[id]">) {
  const { id } = await params;
  const v = await findVendor(id);
  if (!v) notFound();

  return (
    <div className="mx-auto max-w-[1080px]">
      <Link href={`/vendors/${v.id}`} className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-ink/80 hover:text-primary max-lg:hidden">
        <ArrowLeft className="size-4" /> Back to profile
      </Link>

      <div className="mt-4 grid gap-4 max-lg:mt-0 max-lg:gap-3 xl:grid-cols-[320px_1fr]">
        <aside className="h-fit space-y-3 rounded-2xl border-2 border-primary/20 bg-white p-4 max-lg:p-3 max-lg:border max-lg:border-line shadow-[0_10px_26px_-16px_rgba(17,43,32,0.45)] xl:sticky xl:top-20">
          <div className="flex items-center gap-3">
            <span className="relative size-16 shrink-0 overflow-hidden rounded-2xl bg-mint max-lg:size-14">
              <Photo src={unsplash(v.photo, 160)} alt={v.name} fill sizes="64px" className="object-cover" />
            </span>
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-[17px] font-bold text-ink">{v.name} {v.checks.length > 1 && <Verified />}</p>
              <p className="text-[13px] text-ink/80">{v.trade}</p>
              <p className="mt-0.5 flex flex-wrap gap-x-3 text-[13px] text-ink">
                <span className="inline-flex items-center gap-1 font-semibold"><Star className="size-3.5 fill-star text-star" /> {v.rating}</span>
                <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" /> {v.area}</span>
              </p>
            </div>
          </div>
          <p className="flex items-center gap-2 rounded-xl bg-mint/70 px-3 py-2 text-[13px] text-ink">
            <Clock className="size-4 text-primary" /> Usually replies in <span className="font-bold">{v.replyTime}</span>
          </p>
          <div className="rounded-xl border-2 border-line p-3 text-[13px] text-ink/85 max-lg:hidden">
            <p className="font-bold text-ink">How a quotation works</p>
            <ol className="mt-1 list-decimal space-y-0.5 pl-4">
              <li>You describe the work and add photos.</li>
              <li>{v.name.split(" ")[0]} replies with a rough price range.</li>
              <li>If you like it, book a visit. The final price is agreed after checking the work.</li>
            </ol>
          </div>
        </aside>

        <Suspense fallback={<LoadState />}>
          <QuoteForm
            vendorId={v.id}
            vendorName={v.name}
            replyTime={v.replyTime}
            services={v.services.map((s) => ({ id: s.id, title: s.title }))}
            areas={v.serviceAreas?.length ? v.serviceAreas : [v.area]}
          />
        </Suspense>
      </div>
    </div>
  );
}
