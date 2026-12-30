import type { Metadata } from "next";
import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, CalendarCheck, Check, ChevronRight, Clock, HandCoins, MapPin, MessageCircle, ShieldCheck, Star, Wrench } from "lucide-react";
import { cardClass } from "@/components/green-hero";
import { Rating, Verified } from "@/components/ui";
import { priceLabel } from "@/lib/data";
import { findVendor, listCategories, listVendors } from "@/lib/catalog";
import { artFor } from "@/lib/vendor-cards";
import { Photo } from "@/components/photo";
import { cn, unsplash } from "@/lib/utils";
import { ViewTracker } from "@/components/view-tracker";
import { ContactCard } from "../../contact-card";

export async function generateStaticParams() {
  const vendors = await listVendors().catch(() => []);
  const params = vendors.flatMap((v) => v.services.map((s) => ({ id: v.id, serviceId: s.id })));
  // No services yet (a new site): one placeholder lets the build check the page; it shows Not found.
  return params.length ? params : [{ id: "__placeholder__", serviceId: "__placeholder__" }];
}

export async function generateMetadata({ params }: PageProps<"/vendors/[id]/services/[serviceId]">): Promise<Metadata> {
  const { id, serviceId } = await params;
  const v = await findVendor(id);
  const s = v?.services.find((x) => x.id === serviceId);
  return { title: v && s ? `${s.title} by ${v.name}` : "Service" };
}

const steps = [
  { icon: CalendarCheck, title: "Book a Visit", text: "Choose a day and time that suits you." },
  { icon: MessageCircle, title: "Agree the Price", text: "The professional checks the work and tells you the price first." },
  { icon: Wrench, title: "Work Is Done", text: "The work is done at the agreed time." },
  { icon: HandCoins, title: "Pay in Cash", text: "Pay the professional directly when you are happy." },
];

/** The page shell is the same for every service; the service itself streams in behind Suspense. */
export default function ServicePage({ params }: PageProps<"/vendors/[id]/services/[serviceId]">) {
  return (
    <Suspense fallback={<ServiceSkeleton />}>
      <ServiceDetails params={params} />
    </Suspense>
  );
}

function ServiceSkeleton() {
  return (
    <div className="container-page py-6 md:py-10" aria-busy="true" aria-label="Loading service">
      <div className="h-5 w-56 animate-pulse rounded bg-gray-100" />
      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <div className="h-10 w-3/4 animate-pulse rounded-xl bg-gray-100" />
          <div className="aspect-[4/3] w-full max-w-[520px] animate-pulse rounded-2xl bg-mint" />
          <div className="h-40 animate-pulse rounded-2xl bg-gray-100" />
        </div>
        <div className="h-[360px] animate-pulse rounded-3xl bg-gray-100" />
      </div>
    </div>
  );
}

async function ServiceDetails({ params }: { params: PageProps<"/vendors/[id]/services/[serviceId]">["params"] }) {
  const { id, serviceId } = await params;
  const [v, categories] = await Promise.all([findVendor(id), listCategories()]);
  const s = v?.services.find((x) => x.id === serviceId);
  if (!v || !s) notFound();

  const category = categories.find((c) => c.slug === v.category);
  const photo = s.image ?? v.portfolio.find((p) => p.kind === "photo")?.src ?? v.photo;
  const others = v.services.filter((x) => x.id !== s.id);

  return (
    <div className="container-page py-6 max-md:pb-24 max-md:pt-4 md:py-10">
      <ViewTracker vendor={v.id} service={s.id} />
      <nav aria-label="Breadcrumb" className="flex flex-wrap max-md:hidden items-center gap-1 text-[14px] font-medium text-ink/80">
        <Link href="/services" className="hover:text-primary">Services</Link>
        <ChevronRight className="size-4" />
        {category && (
          <>
            <Link href={`/vendors?category=${category.slug}`} className="hover:text-primary">{category.name}</Link>
            <ChevronRight className="size-4" />
          </>
        )}
        <Link href={`/vendors/${v.id}`} className="hover:text-primary">{v.name}</Link>
      </nav>

      <div className="mt-4 grid gap-8 max-md:mt-0 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-6 max-md:flex max-md:flex-col max-md:gap-5 max-md:space-y-0">
          <section className="max-md:order-2">
            <h1 className="text-[23px] font-extrabold sm:text-[28px] leading-tight tracking-tight text-ink md:text-[38px]">{s.title}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[15px] text-ink/85">
              <Rating value={v.rating} count={v.reviews} />
              <span className="inline-flex items-center gap-1"><MapPin className="size-4" /> {v.area}, {v.city}</span>
              <span className="inline-flex items-center gap-1"><Clock className="size-4" /> Usually takes {s.duration}</span>
            </div>
          </section>

          <div className="relative aspect-[4/3] w-full max-w-[520px] overflow-hidden rounded-2xl bg-mint max-md:order-1 max-md:aspect-[16/10]">
            <Photo src={unsplash(photo, 800)} fallbackSrc={artFor(v.category)} alt={`${s.title} by ${v.name}`} fill sizes="(min-width:640px) 520px, 100vw" className="object-cover" priority />
          </div>

          {/* Professional */}
          <Link href={`/vendors/${v.id}`} className={cn(cardClass, "flex items-center gap-4 p-4 transition hover:border-primary/40")}>
            <span className="relative size-16 shrink-0 overflow-hidden rounded-2xl bg-mint">
              <Image src={unsplash(v.photo, 200)} alt={v.name} fill sizes="64px" className="object-cover" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1 text-[18px] font-extrabold text-ink">{v.name} {v.checks.length > 1 && <Verified />}</span>
              <span className="block text-[14px] text-ink/80">
                {v.trade}{v.business ? ` · ${v.business}` : ""} · {v.experience} years experience
              </span>
            </span>
            <span className="hidden items-center gap-1 text-[14px] font-bold text-primary sm:inline-flex">
              View profile <ArrowRight className="size-4" />
            </span>
          </Link>

          {/* About */}
          <section className={cn(cardClass, "p-5 md:p-6")}>
            <h2 className="text-[21px] font-extrabold tracking-tight text-ink">About This Service</h2>
            <p className="mt-2 text-[15px] leading-7 text-ink/85">{s.description}</p>
            <dl className="mt-4 grid gap-3 sm:grid-cols-3">
              {[
                { label: "Usually takes", value: s.duration },
                { label: "Price level", value: priceLabel[s.priceLevel ?? v.priceLevel] },
                { label: "Works", value: v.workDays },
              ].map((d) => (
                <div key={d.label} className="rounded-xl bg-gray-50 p-3">
                  <dt className="text-[12px] font-bold uppercase tracking-wide text-ink/70">{d.label}</dt>
                  <dd className="mt-0.5 text-[15px] font-bold text-ink">{d.value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 flex items-start gap-2 rounded-xl bg-mint p-3 text-[14px] text-ink">
              <HandCoins className="mt-0.5 size-5 shrink-0 text-primary" />
              There is no fixed price. The professional tells you the price after checking the work, and you pay in cash when it is done.
            </p>
          </section>

          {/* Checks */}
          <section className={cn(cardClass, "p-5 md:p-6")}>
            <h2 className="flex items-center gap-2 text-[21px] font-extrabold tracking-tight text-ink">
              <ShieldCheck className="size-6 text-primary" /> What our team checked
            </h2>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {v.checks.map((c) => (
                <li key={c} className="flex items-center gap-2 rounded-xl border-2 border-primary/20 bg-mint/50 px-3 py-2.5 text-[14px] font-semibold text-ink">
                  <Check className="size-4 text-primary" strokeWidth={2.5} /> {c}
                </li>
              ))}
            </ul>
          </section>

          {/* How it works */}
          <section>
            <h2 className="text-[21px] font-extrabold tracking-tight text-ink">How Booking Works</h2>
            <ol className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {steps.map(({ icon: Icon, title, text }, i) => (
                <li key={title} className={cn(cardClass, "p-4")}>
                  <span className="flex items-center gap-2">
                    <span className="grid size-9 place-items-center rounded-xl bg-primary text-white"><Icon className="size-[18px]" /></span>
                    <span className="text-[13px] font-extrabold text-primary">Step {i + 1}</span>
                  </span>
                  <p className="mt-2 text-[16px] font-extrabold text-ink">{title}</p>
                  <p className="text-[14px] text-ink/80">{text}</p>
                </li>
              ))}
            </ol>
          </section>

          {/* Reviews */}
          <section>
            <div className="flex items-end justify-between">
              <h2 className="text-[21px] font-extrabold tracking-tight text-ink">Reviews</h2>
              <Rating value={v.rating} count={v.reviews} />
            </div>
            <div className="mt-3 space-y-3">
              {v.reviewList.slice(0, 3).map((r) => (
                <article key={r.name} className={cn(cardClass, "p-4")}>
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-3">
                      <span className="grid size-10 place-items-center rounded-full bg-mint font-bold text-primary">{r.name[0]}</span>
                      <span>
                        <span className="block font-bold text-ink">{r.name}</span>
                        <span className="block text-[12px] text-ink/70">{r.date}</span>
                      </span>
                    </span>
                    <span className="flex" aria-label={`${r.rating} out of 5`}>
                      {Array.from({ length: 5 }, (_, i) => (
                        <Star key={i} className={i < r.rating ? "size-4 fill-star text-star" : "size-4 text-line"} />
                      ))}
                    </span>
                  </div>
                  <p className="mt-2 text-[15px] text-ink/85">{r.text}</p>
                </article>
              ))}
            </div>
          </section>

          {others.length > 0 && (
            <section>
              <h2 className="text-[21px] font-extrabold tracking-tight text-ink">More from {v.name.split(" ")[0]}</h2>
              <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                {others.map((o) => (
                  <li key={o.id}>
                    <Link href={`/vendors/${v.id}/services/${o.id}`} className={cn(cardClass, "flex h-full items-center gap-3 p-4 transition hover:border-primary/40")}>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[16px] font-extrabold text-ink">{o.title}</span>
                        <span className="block text-[13px] text-ink/80">Usually takes {o.duration}</span>
                      </span>
                      <ArrowRight className="size-5 text-primary" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <Link href={`/vendors/${v.id}`} className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-ink/80 hover:text-primary max-md:hidden">
            <ArrowLeft className="size-4" /> Back to {v.name}&apos;s profile
          </Link>
        </div>

        {/* Phones: the booking button stays in reach, above the tabs */}
        <div className="fixed inset-x-0 bottom-[calc(63px+env(safe-area-inset-bottom))] z-30 flex items-center gap-3 border-t border-line bg-white/95 px-4 py-2.5 backdrop-blur md:hidden">
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[15px] font-bold text-ink">{s.title}</span>
            <span className="block truncate text-[12px] text-muted">by {v.name}</span>
          </span>
          <a href="#book" className="inline-flex h-11 items-center rounded-xl bg-primary px-6 text-[15px] font-bold text-white active:bg-primary-hover">Book Visit</a>
        </div>

        <aside id="book" className="scroll-mt-20">
          <div className="lg:sticky lg:top-24">
            <ContactCard vendorId={v.id} vendorName={v.name} replyTime={v.replyTime} serviceId={s.id} />
          </div>
        </aside>
      </div>
    </div>
  );
}
