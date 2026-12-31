"use client";

import { useState } from "react";
import Link from "next/link";
import { CircleCheck, Loader2 } from "lucide-react";
import { PhotoPicker } from "@/components/photo-picker";
import { Button, buttonClass, Field, inputClass } from "@/components/ui";
import { api, ApiError, type Upload } from "@/lib/api";
import { whenOptions, type JobPost } from "@/lib/job-posts";
import { AreaInput, areaProblem } from "@/components/area-input";
import { Dropdown } from "@/components/dropdown";
import { cn, showFirstError } from "@/lib/utils";

type Form = { category: string; title: string; area: string; when: string; budget: string; details: string };
type Errors = Partial<Record<keyof Form | "photos" | "form", string>>;
const empty: Form = { category: "", title: "", area: "", when: "", budget: "", details: "" };
/** API field names that differ from the form's. */
const fieldFor: Record<string, keyof Errors> = { whenNeeded: "when" };

export function PostJobForm({ categories, areas }: { categories: { slug: string; name: string }[]; areas: string[] }) {
  const [form, setForm] = useState<Form>(empty);
  const [photos, setPhotos] = useState<Upload[]>([]);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<JobPost | null>(null);

  const setVal = (k: keyof Form) => (v: string) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((x) => ({ ...x, [k]: undefined }));
  };
  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((x) => ({ ...x, [k]: undefined }));
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const next: Errors = {};
    if (!form.category) next.category = "Choose a service";
    if (form.title.trim().length < 8) next.title = "Give it a short title (at least 8 letters)";
    if (areaProblem(form.area)) next.area = areaProblem(form.area);
    if (!form.when) next.when = "Choose when you need it";
    if (form.budget && Number(form.budget) < 100) next.budget = "Enter a budget of at least PKR 100, or leave it empty";
    if (form.details.trim().length < 20) next.details = "Add a little more detail (at least 20 letters) so professionals can reply with a price";
    setErrors(next);
    if (Object.keys(next).length) return showFirstError();

    setBusy(true);
    try {
      const body = {
        category: form.category,
        area: form.area,
        title: form.title,
        details: form.details,
        whenNeeded: form.when,
        budget: form.budget ? Math.round(Number(form.budget)) : null,
        photos: photos.map((p) => p.key),
      };
      setDone(await api<JobPost>("/job-posts", { method: "POST", body }));
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fields).length) {
        setErrors(Object.fromEntries(Object.entries(err.fields).map(([k, v]) => [fieldFor[k] ?? k, v])));
      } else {
        setErrors({ form: err instanceof ApiError ? err.message : "Could not post it. Please try again." });
      }
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="rounded-3xl bg-white p-8 text-center shadow-xl shadow-ink/5 md:p-12">
        <CircleCheck className="mx-auto size-16 text-brand" />
        <h2 className="mt-4 text-3xl font-bold">Your Need Is Posted</h2>
        <p className="mx-auto mt-2 max-w-md text-muted">Professionals near you will reply with their price for “{done.title}”. Choose the one you like.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href={`/dashboard/jobs/${done.id}`} className={buttonClass({})}>See My Need {done.ref}</Link>
          <Button variant="outline" onClick={() => { setForm(empty); setPhotos([]); setDone(null); }}>Post Another Need</Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-5 rounded-3xl bg-white p-5 shadow-xl shadow-ink/5 max-lg:rounded-2xl max-lg:border max-lg:border-line max-lg:p-4 max-lg:shadow-none md:p-8">
      <div className="grid gap-5 md:grid-cols-2">
        <Field label="Service" error={errors.category}>
          <Dropdown
            value={form.category}
            onChange={setVal("category")}
            invalid={!!errors.category}
            placeholder="Select a service"
            options={categories.map((c) => ({ value: c.slug, label: c.name }))}
          />
        </Field>
        <Field label="Job title" error={errors.title}>
          <input value={form.title} onChange={set("title")} maxLength={80} placeholder="Paint a 3 bedroom house" className={inputClass} />
        </Field>
        <Field label="Area" error={errors.area}>
          <AreaInput value={form.area} onChange={setVal("area")} invalid={!!errors.area} areas={areas} aria-label="Area" />
        </Field>
        <Field label="When do you need it?" error={errors.when}>
          <Dropdown
            value={form.when}
            onChange={setVal("when")}
            invalid={!!errors.when}
            placeholder="Select timing"
            options={whenOptions}
          />
        </Field>
      </div>
      <Field label="Budget (optional)" hint="Professionals can still send a different price." error={errors.budget}>
        <div className="relative">
          <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-semibold text-muted">PKR</span>
          <input type="number" inputMode="numeric" min={0} value={form.budget} onChange={set("budget")} placeholder="50,000" className={cn(inputClass, "pl-14")} />
        </div>
      </Field>
      <Field label="Describe the work" error={errors.details}>
        <textarea rows={5} maxLength={800} value={form.details} onChange={set("details")} placeholder="3 bedrooms, a lounge and a kitchen. Walls need putty in some places. Paint will be provided by me." className={cn(inputClass, "h-auto py-3")} />
      </Field>
      <div>
        <span className="mb-1.5 block text-sm font-semibold">Photos (optional)</span>
        <PhotoPicker photos={photos} onChange={setPhotos} max={6} hint="Photos help professionals send closer offers. Up to 6, 5 MB each." />
        {errors.photos && <span className="mt-1 block text-sm font-medium text-danger">{errors.photos}</span>}
      </div>
      {errors.form && <p role="alert" className="text-sm font-medium text-danger">{errors.form}</p>}
      <Button type="submit" size="lg" className="w-full md:w-auto" disabled={busy}>
        {busy && <Loader2 className="size-5 animate-spin" />} Post and Get a Professional
      </Button>
    </form>
  );
}
