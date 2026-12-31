import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MapPin, MessageCircle, Star } from "lucide-react";
import { LoadState } from "@/components/portal-ui";
import { Verified } from "@/components/ui";
import { findVendor } from "@/lib/catalog";
import { unsplash } from "@/lib/utils";
import { BookingCard } from "./booking-card";
import { Photo } from "@/components/photo";

/** Signed-in only: the sign-in check runs in the browser, so Next cannot prerender this page to validate it. */
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/dashboard/book/[id]">): Promise<Metadata> {
  const { id } = await params;
  const v = await findVendor(id);
  return { title: v ? `Book ${v.name}` : "Book a visit" };
}

export default async function BookVendorPage({ params }: PageProps<"/dashboard/book/[id]">) {
  const { id } = await params;
  const v = await findVendor(id);
  if (!v) notFound();

  return (
    <div className="mx-auto max-w-[1180px]">
      <Link href={`/vendors/${v.id}`} className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-ink/80 hover:text-primary max-lg:hidden">
        <ArrowLeft className="size-4" /> Back to profile
      </Link>

      <div className="mt-4 grid gap-4 max-lg:mt-0 max-lg:gap-3 xl:grid-cols-[340px_minmax(0,1fr)]">
        <aside className="h-fit rounded-2xl border-2 border-primary/20 bg-white p-4 max-lg:p-3 max-lg:border max-lg:border-line shadow-[0_10px_26px_-16px_rgba(17,43,32,0.45)] xl:sticky xl:top-20">
          <div className="flex items-center gap-4">
            <span className="relative size-20 shrink-0 overflow-hidden rounded-2xl bg-mint max-lg:size-14">
              <Photo src={unsplash(v.photo, 200)} alt={v.name} fill sizes="80px" className="object-cover" />
            </span>
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-lg font-bold text-ink">
                {v.name} {v.checks.length > 1 && <Verified />}
              </p>
              <p className="text-sm text-muted">{v.trade}</p>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                <span className="inline-flex items-center gap-1 font-semibold">
                  <Star className="size-4 fill-star text-star" aria-hidden /> {v.rating}
                  <span className="font-normal text-muted">({v.reviews})</span>
                </span>
                <span className="inline-flex items-center gap-1 text-muted">
                  <MapPin className="size-4" aria-hidden /> {v.area}
                </span>
              </p>
            </div>
          </div>
          <p className="mt-4 rounded-2xl bg-mint px-4 py-3 text-sm text-ink max-lg:hidden">
            Usually replies in <span className="font-semibold">{v.replyTime}</span>. Works {v.workDays}.
          </p>
          <Link
            href={`/dashboard/messages?with=${v.id}`}
            className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-line font-semibold max-lg:hidden text-ink transition hover:border-primary hover:text-primary"
          >
            <MessageCircle className="size-5" /> Message {v.name.split(" ")[0]} first
          </Link>
        </aside>

        <Suspense fallback={<LoadState />}>
          <BookingCard vendorId={v.id} vendorName={v.name} services={v.services} areas={v.serviceAreas?.length ? v.serviceAreas : [v.area]} city={v.city} />
        </Suspense>
      </div>
    </div>
  );
}
