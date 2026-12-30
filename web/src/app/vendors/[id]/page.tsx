import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BadgeCheck, Briefcase, Store, Users, ChevronRight, CalendarDays, Clock, MapPin, Navigation, ShieldCheck, Star } from "lucide-react";
import { Rating, Verified } from "@/components/ui";
import { AccountTypeTag } from "@/components/cards";
import { directionsUrl, unsplash } from "@/lib/utils";
import { findVendor, listVendors } from "@/lib/catalog";
import { ViewTracker } from "@/components/view-tracker";
import { PinMap } from "@/components/pin-map";
import { ContactCard } from "./contact-card";
import { businessPlaces, teamSizes } from "@/lib/vendor-portal";
import { Photo } from "@/components/photo";

export async function generateStaticParams() {
  // The build should not fail when the API is briefly down: pages then render on first visit.
  const vendors = await listVendors().catch(() => []);
  // With no professionals yet (a new site), one placeholder lets the build check the page; it shows Not found.
  return vendors.length ? vendors.map((v) => ({ id: v.id })) : [{ id: "__placeholder__" }];
}

export async function generateMetadata({ params }: PageProps<"/vendors/[id]">): Promise<Metadata> {
  const { id } = await params;
  const v = await findVendor(id);
  return { title: v ? `${v.name}, ${v.trade} in ${v.city}` : "Professional" };
}

export default async function VendorProfile({ params }: PageProps<"/vendors/[id]">) {
  const { id } = await params;
  const v = await findVendor(id);
  if (!v) notFound();

  const stats = [
    { icon: Briefcase, label: "Jobs done", value: v.jobs },
    { icon: Star, label: "Rating", value: v.rating.toFixed(1) },
    { icon: CalendarDays, label: "Experience", value: `${v.experience} yrs` },
    { icon: Clock, label: "Replies in", value: v.replyTime },
  ];

  return (
    <div className="container-page py-6 md:py-10">
      <ViewTracker vendor={v.id} />
      <Link href="/vendors" className="inline-flex h-10 items-center gap-2 text-sm font-semibold text-muted hover:text-primary max-md:hidden">
        <ArrowLeft className="size-4" /> Back to results
      </Link>

      <div className="mt-4 grid gap-8 max-md:mt-0 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-8">
          {/* Header */}
          <section className="flex flex-col gap-5 rounded-3xl bg-mint p-5 sm:flex-row sm:items-center md:p-8">
            <div className="relative size-28 shrink-0 overflow-hidden rounded-2xl bg-white md:size-36">
              <Photo src={unsplash(v.photo, 400)} alt={v.name} fill sizes="144px" className="object-cover" priority />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-[28px] font-bold leading-tight md:text-4xl">{v.name}</h1>
                {v.checks.length > 1 && <Verified className="size-7" />}
              </div>
              <p className="mt-1 flex flex-wrap items-center gap-2 text-lg text-muted">
                {v.trade}{v.business ? ` · ${v.business}` : ""}
                <AccountTypeTag business={v.business} className="text-[13px]" />
              </p>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
                <Rating value={v.rating} count={v.reviews} />
                <span className="inline-flex items-center gap-1"><MapPin className="size-4" /> {v.area}, {v.city}</span>
                <span className={v.available ? "font-semibold text-primary" : "font-semibold text-amber-700"}>
                  {v.available ? "● Available for bookings" : "● Busy this week"}
                </span>
              </div>
            </div>
          </section>

          {/* Stats */}
          <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {stats.map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex items-center gap-3 rounded-2xl border border-line p-4">
                <span className="grid size-11 place-items-center rounded-xl bg-mint text-primary"><Icon className="size-5" /></span>
                <span>
                  <span className="block text-xs text-muted">{label}</span>
                  <span className="block text-lg font-bold">{value}</span>
                </span>
              </div>
            ))}
          </section>

          <section>
            <h2 className="mb-3 text-xl font-bold md:text-2xl">About</h2>
            <p className="text-muted">{v.about}</p>
            <p className="mt-3 text-sm"><span className="font-semibold">Working hours:</span> <span className="text-muted">{v.workDays}</span></p>
          </section>

          {v.businessDetails && (
            <section>
              <h2 className="mb-3 text-xl font-bold md:text-2xl">About the Business</h2>
              <dl className="grid gap-3 sm:grid-cols-3">
                {[
                  { icon: Users, label: "Team", value: teamSizes.find((t) => t.id === v.businessDetails!.teamSize)?.label },
                  { icon: Store, label: "Works from", value: businessPlaces.find((p) => p.id === v.businessDetails!.place)?.label },
                  { icon: BadgeCheck, label: "Registration", value: v.businessDetails.registered ? "Registered business" : "Not registered" },
                ]
                  .filter((d) => d.value)
                  .map(({ icon: Icon, label, value }) => (
                    <div key={label} className="flex items-center gap-3 rounded-2xl border border-line p-4">
                      <span className="grid size-10 place-items-center rounded-xl bg-mint text-primary"><Icon className="size-5" aria-hidden /></span>
                      <span>
                        <dt className="text-xs text-muted">{label}</dt>
                        <dd className="font-bold">{value}</dd>
                      </span>
                    </div>
                  ))}
              </dl>
              {v.businessDetails.registered && <p className="mt-2 text-xs text-muted">Registration is as stated by the business.</p>}
            </section>
          )}

          {v.location && (
            <section>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-bold md:text-2xl">Where to Find {v.business ? "Us" : "Me"}</h2>
                <a
                  href={directionsUrl(v.location)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-[14px] font-semibold text-white transition hover:bg-primary/90"
                >
                  <Navigation className="size-4" /> Get Directions
                </a>
              </div>
              <PinMap value={v.location} />
              <p className="mt-2 flex items-center gap-1.5 text-sm text-muted"><MapPin className="size-4" /> {v.area}, {v.city}. Call or book before you visit.</p>
            </section>
          )}

          {/* Verification */}
          <section className="rounded-2xl border border-line p-5">
            <h2 className="flex items-center gap-2 text-lg font-bold"><ShieldCheck className="size-5 text-brand" /> What KaamSet has checked</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {v.checks.map((c) => (
                <li key={c} className="rounded-full bg-mint px-3 py-1.5 text-sm font-semibold text-primary">✓ {c}</li>
              ))}
            </ul>
          </section>

          {/* Services */}
          <section>
            <h2 className="mb-4 text-xl font-bold md:text-2xl">Services</h2>
            <div className="divide-y divide-line rounded-2xl border border-line">
              {v.services.map((s) => (
                <Link key={s.id} href={`/vendors/${v.id}/services/${s.id}`} className="group flex items-center gap-4 p-5 transition hover:bg-mint/50">
                  <div className="min-w-0 flex-1">
                    <h3 className="font-bold group-hover:text-primary">{s.title}</h3>
                    <p className="text-sm text-muted">{s.description}</p>
                    <p className="mt-1 text-xs text-muted">Takes {s.duration}</p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-primary">Details <ChevronRight className="size-4" /></span>
                </Link>
              ))}
            </div>
          </section>

          {/* Portfolio: photos and videos of past work, paid plans only. */}
          {v.portfolio.length > 0 && (
            <section>
              <h2 className="mb-4 text-xl font-bold md:text-2xl">Past Work</h2>
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {v.portfolio.map((p, i) => (
                  <li key={p.src}>
                    <figure>
                      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-mint">
                        {p.kind === "video" ? (
                          <video src={p.src} controls preload="metadata" className="size-full object-cover" aria-label={p.caption || `${v.name} work video ${i + 1}`} />
                        ) : (
                          <a href={p.src} target="_blank" rel="noreferrer" className="block size-full">
                            <Image src={p.src} alt={p.caption || `${v.name} work sample ${i + 1}`} fill sizes="(max-width: 640px) 50vw, 260px" unoptimized className="object-cover transition hover:scale-[1.03]" />
                          </a>
                        )}
                      </div>
                      {p.caption && <figcaption className="mt-1.5 line-clamp-2 text-[14px] font-medium text-ink/85">{p.caption}</figcaption>}
                    </figure>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Reviews */}
          <section>
            <div className="mb-4 flex items-end justify-between">
              <h2 className="text-xl font-bold md:text-2xl">Reviews</h2>
              <Rating value={v.rating} count={v.reviews} />
            </div>
            <div className="space-y-3">
              {v.reviewList.length === 0 && <p className="rounded-2xl border border-line p-5 text-muted">No reviews yet. Reviews come only from customers who booked through KaamSet.</p>}
              {v.reviewList.map((r, i) => (
                <article key={i} className="rounded-2xl border border-line p-5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="grid size-10 place-items-center rounded-full bg-mint font-bold text-primary">{r.name[0]}</span>
                      <div>
                        <div className="font-semibold">{r.name}</div>
                        <div className="text-xs text-muted">{r.date}</div>
                      </div>
                    </div>
                    <span className="flex" aria-label={`${r.rating} out of 5`}>
                      {Array.from({ length: 5 }, (_, i) => (
                        <Star key={i} className={i < r.rating ? "size-4 fill-star text-star" : "size-4 text-line"} />
                      ))}
                    </span>
                  </div>
                  <p className="mt-3 text-muted">{r.text}</p>
                  {r.reply && (
                    <p className="mt-3 rounded-xl border-l-4 border-primary bg-mint/50 px-3 py-2 text-[14px] text-ink">
                      <span className="font-semibold">Reply from {v.name.split(" ")[0]}:</span> {r.reply}
                    </p>
                  )}
                </article>
              ))}
            </div>
          </section>
        </div>

        <aside id="book" className="scroll-mt-28">
          <div className="lg:sticky lg:top-24">
            <ContactCard vendorId={v.id} vendorName={v.name} replyTime={v.replyTime} />
          </div>
        </aside>
      </div>
    </div>
  );
}
