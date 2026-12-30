"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AlertTriangle, CalendarDays, Check, Loader2, MapPin, Pause, Pencil, Play, Rocket, Trash2, X } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import { cn } from "@/lib/utils";
import { pkr, statusLabel, type MyService, type PlanOverview } from "@/lib/vendor-api";
import { workPlaces, type ServiceStatus } from "@/lib/vendor-portal";
import { LoadState, outlineBtn, portalCard, primaryBtn, StatusPill } from "@/components/portal-ui";

const filters: ("All" | ServiceStatus)[] = ["All", "Live", "Under review", "Changes needed", "Paused"];

const updated = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

export function ServicesList() {
  const services = useApi<MyService[]>("/vendor/services");
  const plan = useApi<PlanOverview>("/vendor/plan");
  if (!services.data || !plan.data) {
    return <LoadState error={services.error ?? plan.error} onRetry={() => { services.reload(); plan.reload(); }} />;
  }
  return <List list={services.data} setList={services.setData} plan={plan.data} setPlan={plan.setData} />;
}

function List({ list, setList, plan, setPlan }: { list: MyService[]; setList: (l: MyService[]) => void; plan: PlanOverview; setPlan: (p: PlanOverview) => void }) {
  const [filter, setFilter] = useState<(typeof filters)[number]>("All");
  const [boosting, setBoosting] = useState<MyService | null>(null);
  const [deleting, setDeleting] = useState<MyService | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const boosted = plan.openRequests.filter((r) => r.item === "boost").map((r) => r.serviceId);

  const label = (s: MyService) => statusLabel[s.status];
  const shown = filter === "All" ? list : list.filter((s) => label(s) === filter);
  const count = (f: (typeof filters)[number]) => (f === "All" ? list.length : list.filter((s) => label(s) === f).length);

  async function act(id: string, run: () => Promise<void>) {
    setBusy(id);
    setNotice(null);
    try {
      await run();
    } catch (e) {
      setNotice(e instanceof ApiError ? e.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(null);
    }
  }
  const move = (s: MyService, to: "pause" | "resume") =>
    act(s.id, async () => {
      const next = await api<MyService>(`/vendor/services/${s.id}/${to}`, { method: "POST" });
      setList(list.map((x) => (x.id === s.id ? next : x)));
    });
  const remove = (s: MyService) => {
    setDeleting(null);
    return act(s.id, async () => {
      await api(`/vendor/services/${s.id}`, { method: "DELETE" });
      setList(list.filter((x) => x.id !== s.id));
      setNotice(`“${s.title}” was deleted.`);
    });
  };
  const boost = (s: MyService) => {
    setBoosting(null);
    return act(s.id, async () => {
      setPlan(await api<PlanOverview>("/vendor/plan/requests", { method: "POST", body: { item: "boost", serviceId: s.id } }));
      setNotice("Boost request sent. Our team will call you to turn it on.");
    });
  };

  return (
    <>
      {((plan.plan === "basic" && list.length >= 1) || (plan.plan === "verified" && list.length >= 10)) && (
        <p className="mb-4 rounded-xl border-2 border-primary/20 bg-mint px-4 py-3 text-[14px] font-medium text-ink">
          {plan.plan === "basic" ? "The free Basic plan has 1 service." : "The Verified plan has up to 10 services."} To add more,{" "}
          <Link href="/vendor/plan" className="font-bold text-primary hover:underline">{plan.plan === "basic" ? "upgrade to Verified or Featured" : "upgrade to Featured for unlimited services"}</Link>.
        </p>
      )}
      {notice && (
        <p role="status" className="mb-4 rounded-xl border-2 border-primary/20 bg-mint px-4 py-3 text-[14px] font-medium text-ink">
          {notice}
        </p>
      )}
      <div className="mb-4 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
        {filters.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={cn(
              "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border-2 px-4 text-[14px] font-semibold transition",
              filter === f ? "border-primary bg-primary text-white" : "border-line bg-white text-ink hover:border-primary/40",
            )}
          >
            {f}
            <span className={cn("rounded-full px-1.5 text-[12px]", filter === f ? "bg-white/20" : "bg-gray-100")}>{count(f)}</span>
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <div className={cn(portalCard, "p-10 text-center")}>
          <p className="text-[17px] font-extrabold text-ink">{list.length ? "No services here" : "No services yet"}</p>
          <p className="text-[14px] text-ink/80">{list.length ? "Try another filter, or add a new service." : "Add the first service you offer. Our team checks it, then customers can find you."}</p>
        </div>
      ) : (
        <ul className="space-y-3 sm:space-y-4">
          {shown.map((s) => (
            <li key={s.id} className={cn(portalCard, "overflow-hidden max-lg:border max-lg:border-line")}>
              {/* Phones: a small photo beside the title, as in an app list */}
              <div className="flex gap-3 p-3 sm:gap-4 sm:p-4">
                <div className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-mint sm:aspect-[4/3] sm:size-auto sm:w-44">
                  {s.photos[0] && <Image src={s.photos[0].url} alt={s.title} fill sizes="176px" unoptimized className="object-cover" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-[16px] font-extrabold leading-snug tracking-tight text-ink sm:text-[18px]">{s.title}</h3>
                      <p className="text-[14px] text-ink/80">{s.category.name}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {boosted.includes(s.id) && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2.5 py-0.5 text-[12px] font-bold text-violet-700">
                          <Rocket className="size-3" /> Boost requested
                        </span>
                      )}
                      <StatusPill status={label(s)} />
                    </div>
                  </div>
                  <p className="mt-2 line-clamp-2 text-[14px] leading-6 text-ink/85 max-sm:hidden">{s.description}</p>
                  <div className="mt-2 flex flex-wrap max-sm:[&>span:first-child]:hidden gap-x-4 gap-y-1 text-[13px] font-medium text-ink/80">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="size-3.5" /> {s.workPlaces.map((w) => workPlaces.find((p) => p.id === w)?.label).join(", ")}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="size-3.5" /> Updated {updated(s.updatedAt)}
                    </span>
                  </div>
                  {s.reviewNote && s.status === "changes_needed" && (
                    <p className="mt-3 flex items-start gap-2 rounded-lg border-2 border-amber-200 bg-warning-soft px-3 py-2 text-[13px] font-medium text-ink">
                      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-700" />
                      <span>
                        <b>Our team:</b> {s.reviewNote}
                      </span>
                    </p>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 border-t-2 border-line bg-gray-50/60 px-4 py-3 max-sm:flex-nowrap max-sm:gap-1.5 max-sm:border-t max-sm:px-3 max-sm:py-2.5 max-sm:[&>*]:flex-1 max-sm:[&>*]:justify-center max-sm:[&>*]:px-2 max-sm:[&>*]:text-[13px]">
                <Link href={`/vendor/services/${s.id}`} className={cn(outlineBtn, "h-9")}>
                  <Pencil className="size-4" /> {s.status === "changes_needed" ? "Fix and Resend" : "Edit"}
                </Link>
                {s.status === "live" && (
                  <button type="button" disabled={busy === s.id} onClick={() => void move(s, "pause")} className={cn(outlineBtn, "h-9")}>
                    {busy === s.id ? <Loader2 className="size-4 animate-spin" /> : <Pause className="size-4" />} Pause
                  </button>
                )}
                {s.status === "paused" && (
                  <button type="button" disabled={busy === s.id} onClick={() => void move(s, "resume")} className={cn(outlineBtn, "h-9")}>
                    {busy === s.id ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />} Show Again
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy === s.id}
                  onClick={() => setDeleting(s)}
                  className={cn(outlineBtn, "h-9 text-red-600 hover:border-red-300 hover:bg-red-50 hover:text-red-700")}
                >
                  <Trash2 className="size-4" /> Delete
                </button>
                <div className="flex-1 max-sm:hidden" />
                {s.status === "live" && !boosted.includes(s.id) && (
                  <button type="button" onClick={() => setBoosting(s)} className={cn(primaryBtn, "h-9")}>
                    <Rocket className="size-4" /> Boost
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {deleting && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4 max-sm:place-items-end max-sm:p-0" role="dialog" aria-modal="true" aria-labelledby="delete-title">
          <button type="button" aria-label="Close" className="absolute inset-0 bg-ink/50" onClick={() => setDeleting(null)} />
          <div className="relative w-full max-w-md rounded-2xl border-2 border-red-200 bg-white p-6 shadow-2xl max-sm:max-w-none max-sm:rounded-b-none max-sm:rounded-t-3xl max-sm:border-0 max-sm:pb-[calc(24px+env(safe-area-inset-bottom))]">
            <span className="grid size-12 place-items-center rounded-xl bg-red-50 text-red-600">
              <Trash2 className="size-6" />
            </span>
            <h2 id="delete-title" className="mt-4 text-[20px] font-extrabold tracking-tight text-ink">
              Delete “{deleting.title}”?
            </h2>
            <p className="mt-2 text-[14px] text-ink/85">It is removed from your profile with its photos. This can&apos;t be undone.</p>
            <p className="mt-2 text-[14px] text-ink/85">
              If customers have booked or asked about it, it can&apos;t be deleted: <b>Pause</b> it instead to hide it.
            </p>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button type="button" autoFocus onClick={() => setDeleting(null)} className={cn(outlineBtn, "h-10")}>
                Keep it
              </button>
              <button type="button" onClick={() => void remove(deleting)} className="inline-flex h-10 items-center gap-2 rounded-xl bg-red-600 px-4 text-[14px] font-bold text-white hover:bg-red-700">
                <Trash2 className="size-4" /> Delete Service
              </button>
            </div>
          </div>
        </div>
      )}

      {boosting && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4 max-sm:place-items-end max-sm:p-0" role="dialog" aria-modal="true" aria-labelledby="boost-title">
          <button type="button" aria-label="Close" className="absolute inset-0 bg-ink/50" onClick={() => setBoosting(null)} />
          <div className="relative w-full max-w-md rounded-2xl border-2 border-primary/20 bg-white p-6 shadow-2xl max-sm:max-w-none max-sm:rounded-b-none max-sm:rounded-t-3xl max-sm:border-0 max-sm:pb-[calc(24px+env(safe-area-inset-bottom))]">
            <button type="button" onClick={() => setBoosting(null)} aria-label="Close" className="absolute right-3 top-3 grid size-9 place-items-center rounded-lg text-ink/70 hover:bg-gray-100">
              <X className="size-5" />
            </button>
            <span className="grid size-12 place-items-center rounded-xl bg-primary text-white">
              <Rocket className="size-6" />
            </span>
            <h3 id="boost-title" className="mt-4 text-[20px] font-extrabold tracking-tight text-ink">
              Boost This Service
            </h3>
            <p className="mt-1 text-[14px] text-ink/80">{boosting.title}</p>
            <ul className="mt-4 space-y-2 text-[14px] text-ink">
              {["Shown above other services for 7 days", "More customers see your service", "Works with any plan"].map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <Check className="size-4 text-primary" strokeWidth={2.5} /> {t}
                </li>
              ))}
            </ul>
            <p className="mt-4 rounded-xl bg-mint p-3 text-[14px] text-ink">
              <span className="text-[20px] font-extrabold">{pkr(plan.prices.boost)}</span> / week. Our team will call you to activate it. No online payment.
            </p>
            <div className="mt-5 flex gap-2">
              <button type="button" onClick={() => setBoosting(null)} className={cn(outlineBtn, "flex-1")}>
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void boost(boosting)}
                className={cn(primaryBtn, "flex-1")}
              >
                Send Request
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
