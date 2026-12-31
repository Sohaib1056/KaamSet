"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, CalendarCheck, CalendarDays, Check, CircleCheck, Clock, HandCoins, MapPin, MessageCircle, Star, Users, X } from "lucide-react";
import { DetailHero } from "@/components/app-home";
import { LoadState, outlineBtn, portalCard, primaryBtn } from "@/components/portal-ui";
import { Verified } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { whenLabel } from "@/lib/bookings";
import { postStatusLabel, type JobPost, type Offer } from "@/lib/job-posts";
import { useRealtime } from "@/lib/realtime";
import { useApi } from "@/lib/use-api";
import { cn, formatPKR, unsplash, plural } from "@/lib/utils";
import { Photo } from "@/components/photo";

type Sort = "newest" | "rating" | "estimate";

export function JobOffers() {
  const { id } = useParams<{ id: string }>();
  const { data, setData, error, reload } = useApi<JobPost>(`/job-posts/${encodeURIComponent(id)}`);
  // Reload when the other side changes something (a new notice arrives).
  useRealtime("notification:new", reload);
  if (!data) return <LoadState error={error} onRetry={reload} />;
  return <Offers job={data} onChange={(next) => setData(() => next)} />;
}

function Offers({ job, onChange }: { job: JobPost; onChange: (job: JobPost) => void }) {
  const [confirming, setConfirming] = useState<string | null>(null);
  const [closing, setClosing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [failed, setFailed] = useState("");
  const [sort, setSort] = useState<Sort>("newest");
  const status = job.status;

  const offers = [...job.offers].sort((a, b) =>
    sort === "rating"
      ? b.vendor.rating - a.vendor.rating
      : sort === "estimate"
        ? (a.estimate?.[0] ?? Infinity) - (b.estimate?.[0] ?? Infinity)
        : b.createdAt.localeCompare(a.createdAt),
  );
  const chosen = job.offers.find((o) => o.status === "accepted");

  async function run(path: string, done: string) {
    setBusy(true);
    setFailed("");
    try {
      onChange(await api<JobPost>(path, { method: "POST" }));
      setNotice(done);
      setConfirming(null);
      setClosing(false);
    } catch (e) {
      setFailed(e instanceof ApiError ? e.message : "Could not save. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const choose = (o: Offer) =>
    run(`/job-posts/${job.id}/offers/${o.id}/accept`, `You chose ${o.vendor.name}. Book a visit with them at a time that suits you.`);

  return (
    <div className="mx-auto max-w-[1180px] space-y-4">
      <DetailHero
        eyebrow={`${job.category.name} · ${job.ref}`}
        title={job.title}
        badge={<span className="rounded-full bg-white px-2.5 py-1 text-[12px] font-bold text-forest">{postStatusLabel[status]}</span>}
        facts={[
          <><MapPin className="size-3.5 text-[#86efac]" /> {job.area}</>,
          <><CalendarDays className="size-3.5 text-[#86efac]" /> {job.whenNeeded}</>,
        ]}
      />
      <Link href="/dashboard/jobs" className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-ink/80 hover:text-primary max-lg:hidden">
        <ArrowLeft className="size-4" /> All my needs
      </Link>

      {/* Job */}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <section className={cn(portalCard, "overflow-hidden")}>
          <div className="border-b border-line bg-gradient-to-r from-mint/70 to-white px-5 py-4 max-lg:hidden md:px-6">
            <div className="flex flex-wrap items-center gap-2 text-[12px] font-bold">
              <span className="rounded-full bg-white px-2.5 py-1 text-primary ring-1 ring-primary/20">{job.category.name}</span>
              <span className={cn("rounded-full px-2.5 py-1", status === "open" ? "bg-primary text-white" : status === "hired" ? "bg-sky-100 text-sky-800" : "bg-gray-200 text-ink/80")}>
                {postStatusLabel[status]}
              </span>
              <span className="ml-auto font-semibold text-ink/60">{job.ref}</span>
            </div>
            <h2 className="mt-3 text-[24px] font-extrabold leading-tight tracking-tight text-ink first-letter:uppercase md:text-[28px]">{job.title}</h2>
          </div>
          <div className="px-5 py-4 max-lg:px-4 md:px-6 md:py-5">
            <p className="text-[12px] font-bold uppercase tracking-wide text-ink/60">What you need</p>
            <p className="mt-1.5 whitespace-pre-line text-[15px] leading-7 text-ink first-letter:uppercase">{job.details}</p>
          </div>
        </section>

        <aside className={cn(portalCard, "flex flex-col p-5")}>
          {job.budget ? (
            <div className="rounded-xl bg-mint/60 p-4">
              <p className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wide text-primary"><HandCoins className="size-4" /> Your budget</p>
              <p className="mt-1 text-[24px] font-extrabold tracking-tight text-ink">About {formatPKR(job.budget)}</p>
              <p className="text-[12px] text-ink/70">A guide only. The final price is agreed with the professional.</p>
            </div>
          ) : (
            <div className="rounded-xl bg-gray-50 p-4 text-[13px] text-ink/80">No budget given. Professionals will send their estimate.</div>
          )}
          <dl className="mt-4 space-y-3 text-[14px]">
            <Fact icon={MapPin} label="Area" value={job.area} />
            <Fact icon={CalendarDays} label="When" value={job.whenNeeded} />
            <Fact icon={Clock} label="Posted" value={whenLabel(job.createdAt)} />
          </dl>
          {status === "open" && (
            <button type="button" onClick={() => setClosing(!closing)} className={cn(outlineBtn, "mt-5 w-full hover:border-danger hover:text-danger")}>
              <X className="size-4" /> Close This Need
            </button>
          )}
          {closing && status === "open" && (
            <div className="mt-3 space-y-2 rounded-xl border-2 border-red-200 bg-danger-soft p-3">
              <p className="text-[14px] text-ink">Close this need? Professionals can no longer reply.</p>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => setClosing(false)} className={outlineBtn}>Keep Open</button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void run(`/job-posts/${job.id}/close`, "Closed. No more replies will come in.")}
                  className="inline-flex h-10 items-center justify-center rounded-lg bg-danger px-4 text-[14px] font-bold text-white hover:opacity-90 disabled:opacity-60"
                >
                  Close
                </button>
              </div>
            </div>
          )}
        </aside>
      </div>

      {notice && (
        <p role="status" className="flex flex-wrap items-center gap-2 rounded-xl border-2 border-primary/30 bg-mint px-4 py-3 text-[14px] font-semibold text-ink">
          <CircleCheck className="size-5 shrink-0 text-primary" /> {notice}
          {chosen && status === "hired" && (
            <Link href={`/dashboard/book/${chosen.vendor.id}`} className="ml-auto font-bold text-primary hover:underline">Book a visit</Link>
          )}
        </p>
      )}
      {failed && (
        <p role="alert" className="rounded-xl border-2 border-red-200 bg-danger-soft px-4 py-3 text-[14px] font-semibold text-ink">{failed}</p>
      )}

      {/* Offers */}
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h3 className="flex items-center gap-2 text-[20px] font-extrabold tracking-tight text-ink">
          <Users className="size-5 text-primary" /> {job.offers.length} {job.offers.length === 1 ? "professional replied" : "professionals replied"}
        </h3>
        {job.offers.length > 1 && (
          <div className="flex gap-1 rounded-lg bg-gray-100 p-1 text-[13px] font-bold">
            {(
              [
                ["newest", "Newest"],
                ["rating", "Best rated"],
                ["estimate", "Lowest price"],
              ] as [Sort, string][]
            ).map(([k, l]) => (
              <button key={k} type="button" onClick={() => setSort(k)} className={cn("rounded-md px-2.5 py-1.5", sort === k ? "bg-white text-primary shadow-sm" : "text-ink/75")}>
                {l}
              </button>
            ))}
          </div>
        )}
      </div>

      {offers.length === 0 ? (
        <div className={cn(portalCard, "p-6 md:p-8")}>
          <div className="text-center">
            <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-mint text-primary">
              <Users className="size-7" />
            </span>
            <p className="mt-3 text-[18px] font-extrabold text-ink">{status === "open" ? "Waiting for replies" : "No replies came in"}</p>
            <p className="mx-auto mt-1 max-w-lg text-[14px] text-ink/80">
              {status === "open" ? <>Professionals near {job.area} can see what you need. Replies usually come within a few hours.</> : <>This need is closed. Post a new one any time.</>}
            </p>
          </div>
          {status === "open" && (
            <ol className="mt-6 grid gap-3 sm:grid-cols-3">
              {[
                [Users, "They see your need", "Professionals in your area get your request."],
                [MessageCircle, "They send an estimate", "Each reply shows a rough price and a message."],
                [CalendarCheck, "You choose and book", "Pick one, agree the price, and pay cash after the work."],
              ].map(([Icon, title, text], i) => {
                const I = Icon as typeof Users;
                return (
                  <li key={i} className="flex gap-3 rounded-xl border border-line bg-gray-50/60 p-3.5">
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white text-primary ring-1 ring-line"><I className="size-4" /></span>
                    <span>
                      <span className="block text-[14px] font-bold text-ink">{i + 1}. {title as string}</span>
                      <span className="block text-[13px] text-ink/75">{text as string}</span>
                    </span>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {offers.map((o) => {
            const v = o.vendor;
            const st = o.status;
            return (
              <article key={o.id} className={cn(portalCard, "flex flex-col p-4", st === "accepted" && "border-primary ring-2 ring-primary/30", st === "not_chosen" && "opacity-70")}>
                <div className="flex items-start gap-3">
                  {v.photo ? (
                    <span className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-mint">
                      <Photo src={unsplash(v.photo, 160)} alt={v.name} fill sizes="56px" className="object-cover" />
                    </span>
                  ) : (
                    <span className="grid size-14 shrink-0 place-items-center rounded-xl bg-primary text-[16px] font-bold text-white">
                      {v.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1 text-[17px] font-extrabold text-ink">
                      <Link href={`/vendors/${v.id}`} className="hover:text-primary">{v.name}</Link> {v.checks.length > 1 && <Verified />}
                    </p>
                    <p className="text-[13px] text-ink/80">{v.trade} · sent {whenLabel(o.createdAt)}</p>
                    <p className="mt-0.5 inline-flex items-center gap-1 text-[13px] font-semibold text-ink">
                      <Star className="size-3.5 fill-star text-star" /> {v.rating.toFixed(1)} <span className="font-normal text-ink/70">({plural(v.reviews, "review")})</span>
                    </p>
                  </div>
                  {st === "accepted" && <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-[12px] font-bold text-white"><Check className="size-3.5" /> Chosen</span>}
                  {st === "not_chosen" && <span className="rounded-full bg-gray-100 px-2.5 py-1 text-[12px] font-bold text-ink/80">Not chosen</span>}
                </div>

                <p className="mt-3 flex-1 rounded-xl bg-gray-50 p-3 text-[14px] leading-6 text-ink">{o.message}</p>

                <div className="mt-3 grid grid-cols-2 gap-2 text-[13px]">
                  <div className="rounded-lg border-2 border-line p-2">
                    <p className="font-bold uppercase tracking-wide text-ink/70">Rough estimate</p>
                    <p className="text-[15px] font-extrabold text-ink">{o.estimate ? `${formatPKR(o.estimate[0])} to ${o.estimate[1].toLocaleString("en-US")}` : "After checking"}</p>
                  </div>
                  <div className="rounded-lg border-2 border-line p-2">
                    <p className="font-bold uppercase tracking-wide text-ink/70">Can start</p>
                    <p className="text-[15px] font-extrabold text-ink">{o.canStart}</p>
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap gap-1">
                  {v.checks.map((c) => (
                    <span key={c} className="rounded-full bg-mint px-2 py-0.5 text-[11px] font-bold text-primary">{c}</span>
                  ))}
                </div>

                {status === "open" && st === "new" && (
                  <>
                    {confirming === o.id ? (
                      <div className="mt-3 space-y-2 rounded-xl border-2 border-primary/30 bg-mint p-3">
                        <p className="text-[14px] text-ink">
                          Choose <span className="font-bold">{v.name}</span>? No one else can reply after this, and the others are told. Then book a visit with {v.name.split(" ")[0]}.
                        </p>
                        <div className="flex gap-2">
                          <button type="button" onClick={() => setConfirming(null)} className={cn(outlineBtn, "flex-1")}>Back</button>
                          <button type="button" disabled={busy} onClick={() => void choose(o)} className={cn(primaryBtn, "flex-1 disabled:opacity-60")}><Check className="size-4" /> Yes, Choose</button>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <Link href={`/dashboard/messages?with=${v.id}`} className={outlineBtn}><MessageCircle className="size-4" /> Message</Link>
                        <button type="button" onClick={() => setConfirming(o.id)} className={primaryBtn}>Choose</button>
                      </div>
                    )}
                  </>
                )}
                {st === "accepted" && (
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <Link href={`/dashboard/messages?with=${v.id}`} className={outlineBtn}><MessageCircle className="size-4" /> Message</Link>
                    <Link href={`/dashboard/book/${v.id}`} className={primaryBtn}><CalendarCheck className="size-4" /> Book a Visit</Link>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      <p className="flex items-start gap-2 rounded-xl bg-gray-50 p-3 text-[13px] text-ink/80">
        <HandCoins className="mt-0.5 size-4 shrink-0 text-primary" />
        Estimates are a rough guide. The professional checks the work and agrees the final price with you before starting. You pay in cash after the work.
      </p>
    </div>
  );
}

function Fact({ icon: Icon, label, value }: { icon: typeof MapPin; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-gray-50 text-primary"><Icon className="size-4" /></span>
      <span className="min-w-0">
        <dt className="text-[12px] font-semibold text-ink/60">{label}</dt>
        <dd className="truncate font-bold text-ink">{value}</dd>
      </span>
    </div>
  );
}
