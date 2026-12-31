"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, Expand, Film, ImagePlus, Images, Lightbulb, Loader2, Lock, Trash2, Upload } from "lucide-react";
import { Dropdown } from "@/components/dropdown";
import { LoadState, PageHeader, portalCard, primaryBtn } from "@/components/portal-ui";
import { api, ApiError, uploadFile } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import { cn } from "@/lib/utils";
import type { MyService, PlanOverview, PortfolioEntry } from "@/lib/vendor-api";

const GOAL = 3;
const MAX_ITEMS = 30;
const ACCEPT = "image/png,image/jpeg,image/webp,video/mp4,video/webm";
const MAX_PHOTO = 5 * 1024 * 1024;
const MAX_VIDEO = 50 * 1024 * 1024;

export function PortfolioGrid() {
  const items = useApi<PortfolioEntry[]>("/vendor/portfolio");
  const services = useApi<MyService[]>("/vendor/services");
  const plan = useApi<PlanOverview>("/vendor/plan");
  if (!items.data || !services.data || !plan.data) {
    return <LoadState error={items.error ?? services.error ?? plan.error} onRetry={() => { items.reload(); services.reload(); plan.reload(); }} />;
  }
  // Work photos are a paid-plan feature: Basic vendors can only tidy up what they already have.
  return <Grid items={items.data} setItems={items.setData} services={services.data} locked={plan.data.plan === "basic"} />;
}

function Grid({ items, setItems, services, locked }: { items: PortfolioEntry[]; setItems: (fn: (cur: PortfolioEntry[] | null) => PortfolioEntry[] | null) => void; services: MyService[]; locked: boolean }) {
  const [filter, setFilter] = useState("all");
  const [uploading, setUploading] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const photos = items.filter((i) => i.kind === "photo").length;
  const videos = items.length - photos;
  const shown = filter === "all" ? items : items.filter((i) => (i.service?.id ?? "none") === filter);
  const serviceOptions = [{ value: "", label: "General work" }, ...services.map((s) => ({ value: s.id, label: s.title }))];

  const fail = (e: unknown, fallback: string) => setNotice(e instanceof ApiError ? e.message : fallback);
  const replace = (next: PortfolioEntry) => setItems((cur) => cur?.map((i) => (i.id === next.id ? next : i)) ?? null);

  async function add(files: FileList | null) {
    const picked = Array.from(files ?? []);
    const room = Math.max(0, MAX_ITEMS - items.length - uploading);
    // Too-big files are caught here, before a long upload that would be refused anyway.
    const tooBig = picked.filter((f) => f.size > (f.type.startsWith("video/") ? MAX_VIDEO : MAX_PHOTO));
    const list = picked.filter((f) => !tooBig.includes(f)).slice(0, room);
    const problems = [
      tooBig.length ? `Too big: ${tooBig.map((f) => f.name).join(", ")}. Photos up to 5 MB, videos up to 50 MB.` : "",
      picked.length - tooBig.length > room ? `You can show up to ${MAX_ITEMS} photos and videos, so only ${room} were added.` : "",
    ].filter(Boolean);
    setNotice(problems.length ? problems.join(" ") : null);
    setUploading((n) => n + list.length);
    for (const file of list) {
      try {
        const up = await uploadFile(file);
        const item = await api<PortfolioEntry>("/vendor/portfolio", { method: "POST", body: { file: up.key, caption: "", serviceId: null } });
        setItems((cur) => [item, ...(cur ?? [])]);
      } catch (e) {
        fail(e, `Could not upload ${file.name}. Please try again.`);
      } finally {
        setUploading((n) => n - 1);
      }
    }
  }

  async function edit(item: PortfolioEntry, patch: { caption?: string; serviceId?: string | null }) {
    const body = { caption: patch.caption ?? item.caption, serviceId: patch.serviceId === undefined ? (item.service?.id ?? null) : patch.serviceId };
    try {
      replace(await api<PortfolioEntry>(`/vendor/portfolio/${item.id}`, { method: "PATCH", body }));
      setSaved(item.id);
      setTimeout(() => setSaved((cur) => (cur === item.id ? null : cur)), 2000);
    } catch (e) {
      fail(e, "Could not save the change. Please try again.");
    }
  }

  async function remove(item: PortfolioEntry) {
    setConfirming(null);
    try {
      await api(`/vendor/portfolio/${item.id}`, { method: "DELETE" });
      setItems((cur) => cur?.filter((x) => x.id !== item.id) ?? null);
    } catch (e) {
      fail(e, "Could not delete it. Please try again.");
    }
  }

  const picker = (
    <input
      type="file"
      accept={ACCEPT}
      multiple
      className="sr-only"
      disabled={uploading > 0}
      onChange={(e) => {
        void add(e.target.files);
        e.target.value = "";
      }}
    />
  );

  return (
    <div className="mx-auto max-w-[1180px]">
      <PageHeader title="Portfolio" subtitle="Show customers real photos and short videos of work you have done.">
        {!locked && (
          <label className={cn(primaryBtn, "cursor-pointer")}>
            {uploading ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />} {uploading ? "Uploading…" : "Upload photos or videos"}
            {picker}
          </label>
        )}
      </PageHeader>

      {locked && (
        <div className={cn(portalCard, "mb-4 flex flex-col gap-4 p-5 sm:flex-row sm:items-center")}>
          <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-mint text-primary">
            <Lock className="size-6" />
          </span>
          <div className="flex-1">
            <p className="text-[17px] font-extrabold text-ink">Show your work with the Verified plan</p>
            <p className="text-[14px] text-ink/80">Photos and videos of past work are part of the Verified and Featured plans. Customers see them on your profile while your plan is active.</p>
          </div>
          <Link href="/vendor/plan" className={primaryBtn}>See Plans</Link>
        </div>
      )}

      {notice && (
        <p role="alert" className="mb-4 rounded-xl border-2 border-amber-200 bg-warning-soft px-4 py-3 text-[14px] font-medium text-ink">
          {notice}
        </p>
      )}

      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-[1fr_1fr_2fr]">
        <Stat icon={Images} label="Photos" value={photos} />
        <Stat icon={Film} label="Videos" value={videos} />
        <div className={cn(portalCard, "flex items-center gap-3 p-4 max-sm:col-span-2 max-sm:p-3", items.length >= GOAL && "border-primary/40")}>
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-warning-soft text-amber-700">
            <Lightbulb className="size-5" />
          </span>
          <p className="text-[14px] text-ink">
            {items.length >= GOAL ? (
              <b>Great. Keep adding new work regularly.</b>
            ) : (
              <>
                <b>Add {GOAL - items.length} more.</b> Profiles with at least {GOAL} photos get more requests.
              </>
            )}
          </p>
        </div>
      </div>

      <div className="mb-4 max-w-xs">
        <Dropdown
          value={filter}
          onChange={setFilter}
          options={[{ value: "all", label: "All work" }, { value: "none", label: "General work" }, ...services.map((s) => ({ value: s.id, label: s.title }))]}
          aria-label="Filter by service"
        />
      </div>

      {items.length > 0 && shown.length === 0 && <p className="mb-4 text-[14px] text-ink/80">No work for this service yet. Choose a service under a photo to show it here.</p>}

      <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
        {shown.map((i) => (
          <li key={i.id} className={cn(portalCard, "overflow-hidden")}>
            <div className="relative aspect-[4/3] bg-mint max-sm:aspect-[16/10]">
              {i.kind === "video" ? (
                <video src={i.url} controls preload="metadata" className="size-full object-cover" />
              ) : (
                <a href={i.url} target="_blank" rel="noreferrer" aria-label="Open the full photo" className="group block size-full">
                  <Image src={i.url} alt={i.caption || "Portfolio photo"} fill sizes="(min-width:1280px) 380px, 50vw" unoptimized className="object-cover" />
                  <span className="absolute right-2 top-2 grid size-8 place-items-center rounded-full bg-black/50 text-white opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
                    <Expand className="size-4" />
                  </span>
                </a>
              )}
              {saved === i.id && (
                <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[12px] font-bold text-primary shadow">
                  <Check className="size-3.5" /> Saved
                </span>
              )}
            </div>
            <div className="space-y-2 p-3">
              <input
                defaultValue={i.caption}
                maxLength={80}
                onBlur={(e) => {
                  const caption = e.target.value.trim();
                  if (caption !== i.caption) void edit(i, { caption });
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") e.currentTarget.blur();
                }}
                placeholder="Write a short caption"
                aria-label="Caption"
                className="h-10 w-full rounded-lg border-2 border-line px-3 text-[14px] font-semibold text-ink outline-none placeholder:font-normal placeholder:text-ink/50 focus:border-primary"
              />
              <div className="flex items-center gap-2">
                <div className="min-w-0 flex-1">
                  <Dropdown value={i.service?.id ?? ""} onChange={(v) => void edit(i, { serviceId: v || null })} options={serviceOptions} aria-label="Service" />
                </div>
                <button
                  type="button"
                  onClick={() => setConfirming(i.id)}
                  aria-label="Delete"
                  className="grid size-11 shrink-0 place-items-center rounded-lg border-2 border-line text-ink/70 transition hover:border-red-300 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
              {confirming === i.id && (
                <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-lg border-2 border-red-200 bg-red-50 px-3 py-2">
                  <p className="text-[13px] font-bold text-ink">Delete this {i.kind}? It can&apos;t be undone.</p>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setConfirming(null)} className="h-9 rounded-lg bg-white px-3 text-[13px] font-bold text-ink ring-2 ring-inset ring-line">
                      Keep
                    </button>
                    <button type="button" onClick={() => void remove(i)} className="h-9 rounded-lg bg-red-600 px-3 text-[13px] font-bold text-white hover:bg-red-700">
                      Delete
                    </button>
                  </div>
                </div>
              )}
            </div>
          </li>
        ))}
        {Array.from({ length: uploading }, (_, n) => (
          <li key={`up-${n}`} className={cn(portalCard, "grid min-h-[260px] place-items-center")} role="status">
            <Loader2 className="size-8 animate-spin text-primary" aria-label="Uploading" />
          </li>
        ))}
        {!locked && items.length + uploading < MAX_ITEMS && (
          <li>
            <label className="grid h-full min-h-[260px] cursor-pointer place-items-center rounded-2xl border-2 border-dashed border-primary/40 bg-mint/40 p-6 text-center transition hover:bg-mint">
              <span>
                <ImagePlus className="mx-auto size-9 text-primary" />
                <span className="mt-2 block text-[16px] font-extrabold text-ink">Add new work</span>
                <span className="block text-[13px] text-ink/80">JPG, PNG or WebP up to 5 MB, or an MP4 video up to 50 MB</span>
              </span>
              {picker}
            </label>
          </li>
        )}
      </ul>
    </div>
  );
}

function Stat({ icon: Icon, label, value }: { icon: typeof Images; label: string; value: number }) {
  return (
    <div className={cn(portalCard, "flex items-center gap-3 p-4 max-sm:p-3")}>
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-mint text-primary max-sm:size-9">
        <Icon className="size-5" />
      </span>
      <div>
        <p className="text-[24px] font-extrabold leading-none text-ink">{value}</p>
        <p className="text-[13px] font-bold text-ink/80">{label}</p>
      </div>
    </div>
  );
}
