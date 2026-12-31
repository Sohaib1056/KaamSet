"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { AlertTriangle, ArrowLeft, Camera, Check, FileText, ImagePlus, ListChecks, Loader2, Lock, MapPin, Plus, Send, Sparkles, X } from "lucide-react";
import { Dropdown } from "@/components/dropdown";
import { CardTitle, LoadState, outlineBtn, portalCard, primaryBtn } from "@/components/portal-ui";
import { Field, inputClass } from "@/components/ui";
import { api, ApiError, uploadFile } from "@/lib/api";
import type { PriceLevel } from "@/lib/data";
import { useApi } from "@/lib/use-api";
import { cn } from "@/lib/utils";
import type { FileRef, MyService, VendorProfile } from "@/lib/vendor-api";
import type { VendorCategory } from "@/lib/vendor-api";
import { workPlaces, type WorkPlace } from "@/lib/vendor-portal";

const field = cn(inputClass, "h-11 rounded-lg border-2 text-[15px]");
const DESC_MAX = 800;
const MAX_PHOTOS = 6;
const durations = ["Under 1 hour", "1 to 2 hours", "2 to 4 hours", "Half a day", "Full day", "More than a day"];
const priceLevels: { value: PriceLevel; label: string }[] = [
  { value: "budget", label: "Budget friendly (Rs)" },
  { value: "standard", label: "Standard (Rs Rs)" },
  { value: "premium", label: "Premium (Rs Rs Rs)" },
];

/** Add a service (/vendor/services/new) or edit one (/vendor/services/<id>). */
export function ServiceForm() {
  const { id } = useParams<{ id?: string }>();
  const service = useApi<MyService>(id ? `/vendor/services/${id}` : null);
  const profile = useApi<VendorProfile>("/vendor/profile");
  const categories = useApi<VendorCategory[]>("/vendor/categories");
  const error = service.error ?? profile.error ?? categories.error;
  if ((id && !service.data) || !profile.data || !categories.data) {
    return <LoadState error={error} onRetry={() => { service.reload(); profile.reload(); categories.reload(); }} />;
  }
  if (!profile.data.complete) {
    return (
      <div className={cn(portalCard, "mx-auto mt-6 max-w-lg p-8 text-center")}>
        <h2 className="text-[22px] font-extrabold tracking-tight text-ink">Fill In Your Profile First</h2>
        <p className="mt-1 text-[14px] text-ink/80">Customers see your profile with every service, so it comes first.</p>
        <Link href="/vendor/profile" className={cn(primaryBtn, "mt-5")}>
          Go to My Profile
        </Link>
      </div>
    );
  }
  return <Editor service={service.data ?? undefined} profile={profile.data} categories={categories.data} />;
}

function Editor({ service, profile, categories }: { service?: MyService; profile: VendorProfile; categories: VendorCategory[] }) {
  const router = useRouter();
  const [title, setTitle] = useState(service?.title ?? "");
  const [category, setCategory] = useState(service?.category.slug ?? profile.category ?? categories[0]?.slug ?? "");
  const [description, setDescription] = useState(service?.description ?? "");
  const [duration, setDuration] = useState(service?.duration ?? durations[1]!);
  const [priceLevel, setPriceLevel] = useState<PriceLevel>(service?.priceLevel ?? "standard");
  const [includes, setIncludes] = useState<string[]>(service?.includes ?? []);
  const [item, setItem] = useState("");
  const [where, setWhere] = useState<WorkPlace[]>(service?.workPlaces ?? ["home"]);
  const [photos, setPhotos] = useState<FileRef[]>(service?.photos ?? []);
  const [uploading, setUploading] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!sent) return;
    const t = setTimeout(() => router.push("/vendor/services"), 1800);
    return () => clearTimeout(t);
  }, [sent, router]);

  const addItem = () => {
    const v = item.trim();
    if (v && !includes.includes(v) && includes.length < 10) setIncludes([...includes, v]);
    setItem("");
  };

  function show(err: Record<string, string>) {
    setErrors(err);
    const first = Object.keys(err)[0];
    if (first) document.getElementById(first)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  async function addPhotos(files: File[]) {
    setUploading(files.length);
    for (const file of files) {
      try {
        const up = await uploadFile(file);
        setPhotos((cur) => (cur.length < MAX_PHOTOS ? [...cur, up] : cur));
      } catch (e) {
        setErrors((cur) => ({ ...cur, photos: e instanceof ApiError ? e.message : "Could not upload a photo. Please try again." }));
      } finally {
        setUploading((n) => n - 1);
      }
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (title.trim().length < 8) err.title = "Write a clear title of at least 8 characters";
    if (description.trim().length < 60) err.description = "Describe the work in at least 60 characters";
    if (!where.length) err.where = "Choose where you do this work";
    if (!photos.length) err.photos = "Add at least one photo of your work";
    if (Object.keys(err).length) return show(err);

    setSaving(true);
    try {
      const body = { title: title.trim(), category, description: description.trim(), includes, workPlaces: where, duration, priceLevel, photos: photos.map((p) => p.key) };
      await api(service ? `/vendor/services/${service.id}` : "/vendor/services", { method: service ? "PUT" : "POST", body });
      setSent(true);
    } catch (e) {
      if (e instanceof ApiError && Object.keys(e.fields).length) {
        show(Object.fromEntries(Object.entries(e.fields).map(([k, v]) => [k === "workPlaces" ? "where" : k, v])));
      } else {
        show({ form: e instanceof ApiError ? e.message : "Could not send. Please try again." });
      }
    } finally {
      setSaving(false);
    }
  }

  if (sent) {
    return (
      <div className={cn(portalCard, "mx-auto mt-6 max-w-lg p-8 text-center")}>
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-mint text-primary">
          <Check className="size-7" strokeWidth={3} />
        </span>
        <h2 className="mt-4 text-[22px] font-extrabold tracking-tight text-ink">Sent for Review</h2>
        <p className="mt-1 text-[14px] text-ink/80">Our team will check your service. You will see it go live in My services.</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="mx-auto max-w-[1180px]">
      <Link href="/vendor/services" className="mb-3 inline-flex items-center gap-1.5 text-[14px] font-semibold text-ink/80 hover:text-primary max-lg:hidden">
        <ArrowLeft className="size-4" /> My services
      </Link>
      <div className="mb-5 max-lg:mb-4">
        <h2 className="text-[26px] font-extrabold leading-tight tracking-tight text-ink max-lg:sr-only">{service ? "Edit service" : "Add a service"}</h2>
        <p className="mt-0.5 text-[14px] text-ink/80 max-lg:text-[13px] max-lg:text-ink/65">Clear details and real photos help customers choose you. The price is agreed with each customer.</p>
      </div>

      {service?.reviewNote && service.status === "changes_needed" && (
        <p className="mb-4 flex items-start gap-2 rounded-xl border-2 border-amber-200 bg-warning-soft px-4 py-3 text-[14px] font-medium text-ink">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-700" />
          <span>
            <b>Our team asked for changes:</b> {service.reviewNote}
          </span>
        </p>
      )}
      {service?.status === "live" && (
        <p className="mb-4 rounded-xl bg-sky-50 px-4 py-3 text-[14px] font-medium text-sky-800">
          This service is live. After you save changes, our team checks it again and it is hidden until then.
        </p>
      )}

      <div className="grid gap-4 xl:grid-cols-[1fr_300px]">
        <div className="space-y-4">
          <section className={cn(portalCard, "p-4 md:p-5")}>
            <CardTitle icon={FileText} title="About the Service" />
            <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_220px]">
              <div id="title">
                <Field label="Service title" error={errors.title}>
                  <input value={title} onChange={(e) => setTitle(e.target.value.slice(0, 80))} placeholder="Leak repair and pipe fitting" className={field} />
                </Field>
              </div>
              <div id="category">
                <span className="mb-1.5 block text-sm font-semibold text-ink">Category</span>
                <Dropdown value={category} onChange={setCategory} options={categories.map((c) => ({ value: c.slug, label: c.shown ? c.name : `${c.name} (new, not shown to customers yet)` }))} aria-label="Category" />
                {errors.category && <p className="mt-1 text-sm font-medium text-danger">{errors.category}</p>}
              </div>
            </div>

            <div id="description" className="mt-4">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-ink">Description</span>
                <span
                  title="AI writing is part of the Featured plan"
                  className="inline-flex h-8 cursor-not-allowed items-center gap-1.5 rounded-lg border-2 border-dashed border-violet-300 bg-violet-50 px-3 text-[13px] font-semibold text-violet-700"
                >
                  <Sparkles className="size-4" /> Write with AI <Lock className="size-3.5" />
                </span>
              </div>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value.slice(0, DESC_MAX))}
                rows={6}
                placeholder="What work do you do, what do you bring, and how long does it usually take?"
                className={cn(field, "h-auto resize-y py-3 leading-6")}
              />
              <div className="mt-1 flex justify-between gap-2 text-[13px]">
                {errors.description ? <span className="font-medium text-danger">{errors.description}</span> : <span className="text-ink/80">AI writing comes with the Featured plan.</span>}
                <span className="shrink-0 text-ink/80">
                  {description.length} / {DESC_MAX}
                </span>
              </div>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div id="duration">
                <span className="mb-1.5 block text-sm font-semibold text-ink">Usually takes</span>
                <Dropdown value={duration} onChange={setDuration} options={durations} aria-label="Usually takes" />
              </div>
              <div id="priceLevel">
                <span className="mb-1.5 block text-sm font-semibold text-ink">Price level</span>
                <Dropdown value={priceLevel} onChange={(v) => setPriceLevel(v as PriceLevel)} options={priceLevels} aria-label="Price level" />
                <p className="mt-1 text-[13px] text-ink/80">A guide only. You agree the price with each customer.</p>
              </div>
            </div>
          </section>

          <section className={cn(portalCard, "p-4 md:p-5")}>
            <CardTitle icon={ListChecks} title="What Is Included" subtitle="List the main jobs in this service." />
            <div className="mt-4 flex gap-2">
              <input
                value={item}
                onChange={(e) => setItem(e.target.value.slice(0, 60))}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addItem();
                  }
                }}
                placeholder="Tap fitting"
                className={field}
                aria-label="Add an item"
              />
              <button type="button" onClick={addItem} className={cn(outlineBtn, "h-11 shrink-0")}>
                <Plus className="size-4" /> Add
              </button>
            </div>
            {includes.length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-2">
                {includes.map((t) => (
                  <li key={t} className="inline-flex h-8 items-center gap-1.5 rounded-full border-2 border-primary/30 bg-mint pl-3 pr-1 text-[13px] font-semibold text-ink">
                    {t}
                    <button type="button" onClick={() => setIncludes(includes.filter((x) => x !== t))} aria-label={`Remove ${t}`} className="grid size-6 place-items-center rounded-full hover:bg-white">
                      <X className="size-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section id="where" className={cn(portalCard, "p-4 md:p-5")}>
            <CardTitle icon={MapPin} title="Where Do You Do This Work?" subtitle="Your areas come from your profile." />
            <div className="mt-4 flex flex-wrap gap-2">
              {workPlaces.map((p) => {
                const on = where.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setWhere(on ? where.filter((w) => w !== p.id) : [...where, p.id])}
                    className={cn(
                      "inline-flex h-9 items-center gap-1.5 rounded-full border-2 px-4 text-[14px] font-semibold transition",
                      on ? "border-primary bg-primary text-white" : "border-line bg-white text-ink hover:border-primary/40",
                    )}
                  >
                    {on && <Check className="size-4" />} {p.label}
                  </button>
                );
              })}
            </div>
            {errors.where && <p className="mt-2 text-sm font-medium text-danger">{errors.where}</p>}
          </section>

          <section id="photos" className={cn(portalCard, "p-4 md:p-5")}>
            <CardTitle icon={Camera} title="Photos" subtitle={`Real photos of your work. Up to ${MAX_PHOTOS}, JPG, PNG or WebP, 5 MB each.`} />
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {photos.map((p, i) => (
                <div key={p.key} className="group relative aspect-[4/3] overflow-hidden rounded-xl border-2 border-line bg-mint">
                  <Image src={p.url} alt={`Photo ${i + 1}`} fill sizes="200px" unoptimized className="object-cover" />
                  {i === 0 && <span className="absolute left-1.5 top-1.5 rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-ink shadow">Cover</span>}
                  <button
                    type="button"
                    onClick={() => setPhotos(photos.filter((x) => x.key !== p.key))}
                    aria-label={`Remove photo ${i + 1}`}
                    className="absolute right-1.5 top-1.5 grid size-7 place-items-center rounded-full bg-white text-ink shadow"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              ))}
              {Array.from({ length: uploading }, (_, i) => (
                <div key={`up-${i}`} className="grid aspect-[4/3] place-items-center rounded-xl border-2 border-line bg-mint/50" role="status">
                  <Loader2 className="size-6 animate-spin text-primary" aria-label="Uploading" />
                </div>
              ))}
              {photos.length + uploading < MAX_PHOTOS && (
                <label className="grid aspect-[4/3] cursor-pointer place-items-center rounded-xl border-2 border-dashed border-primary/40 bg-mint/50 text-center text-[13px] font-semibold text-primary transition hover:bg-mint">
                  <span>
                    <ImagePlus className="mx-auto mb-1 size-6" /> Add photo
                  </span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    multiple
                    className="sr-only"
                    onChange={(e) => {
                      setErrors((cur) => Object.fromEntries(Object.entries(cur).filter(([k]) => k !== "photos")));
                      void addPhotos(Array.from(e.target.files ?? []).slice(0, MAX_PHOTOS - photos.length - uploading));
                      e.target.value = "";
                    }}
                  />
                </label>
              )}
            </div>
            {errors.photos && <p className="mt-2 text-sm font-medium text-danger">{errors.photos}</p>}
          </section>
        </div>

        <aside className="space-y-4 xl:sticky xl:top-20 xl:self-start">
          <section className={cn(portalCard, "p-4")}>
            <p className="text-[13px] font-bold uppercase tracking-wide text-ink/70">Preview</p>
            <div className="relative mt-3 aspect-[4/3] overflow-hidden rounded-xl bg-mint">
              {photos[0] ? (
                <Image src={photos[0].url} alt="Service preview" fill sizes="280px" unoptimized className="object-cover" />
              ) : (
                <span className="grid size-full place-items-center text-[13px] font-semibold text-primary">Your photo</span>
              )}
            </div>
            <p className="mt-3 text-[16px] font-extrabold leading-snug text-ink">{title || "Your service title"}</p>
            <p className="text-[13px] text-ink/80">
              {profile.business ?? profile.name} · {categories.find((c) => c.slug === category)?.name}
            </p>
            <p className="mt-2 text-[13px] font-semibold text-primary">Price agreed with you</p>
          </section>
          <section className="rounded-2xl bg-mint p-4 text-[14px] text-ink">
            <p className="font-extrabold">What happens next</p>
            <ol className="mt-2 list-decimal space-y-1 pl-4 text-ink/85">
              <li>Our team checks your service.</li>
              <li>If something is missing, we tell you what to fix.</li>
              <li>Once approved, customers can find it.</li>
            </ol>
          </section>
        </aside>
      </div>

      <div className="sticky bottom-20 max-lg:bottom-[calc(72px+env(safe-area-inset-bottom))] z-20 mt-4 flex items-center justify-end gap-2 rounded-xl border-2 border-primary/15 bg-white/95 p-3 shadow-[0_10px_30px_-12px_rgba(17,43,32,0.35)] backdrop-blur lg:bottom-4">
        {errors.form && (
          <p id="form" role="alert" className="mr-auto text-sm font-semibold text-danger">
            {errors.form}
          </p>
        )}
        <Link href="/vendor/services" className={outlineBtn}>
          Cancel
        </Link>
        <button type="submit" disabled={saving || uploading > 0} className={cn(primaryBtn, "disabled:opacity-60")}>
          {saving ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} {service ? "Save and Send for Review" : "Send for Review"}
        </button>
      </div>
    </form>
  );
}
