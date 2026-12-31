"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CircleCheck, FileText, Loader2, Send } from "lucide-react";
import { Dropdown } from "@/components/dropdown";
import { PhotoPicker } from "@/components/photo-picker";
import { outlineBtn, portalCard, primaryBtn } from "@/components/portal-ui";
import { api, ApiError, type Upload } from "@/lib/api";
import { cn, showFirstError } from "@/lib/utils";

const whenOptions = ["As soon as possible", "This week", "Next week", "Just asking for now"];
const MAX_PHOTOS = 4;

export function QuoteForm({
  vendorId,
  vendorName,
  replyTime,
  services,
  areas,
}: {
  vendorId: string;
  vendorName: string;
  replyTime: string;
  services: { id: string; title: string }[];
  areas: string[];
}) {
  const first = vendorName.split(" ")[0];
  const preset = useSearchParams().get("service");
  const [serviceId, setServiceId] = useState(services.find((s) => s.id === preset)?.id ?? services[0]?.id ?? "");
  const [details, setDetails] = useState("");
  const [area, setArea] = useState("");
  const [when, setWhen] = useState("");
  const [photos, setPhotos] = useState<Upload[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const service = services.find((s) => s.id === serviceId);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (details.trim().length < 20) next.details = "Describe the work in at least 20 letters, e.g. size, problem, what you want done.";
    if (!area) next.area = "Choose your area.";
    if (!when) next.whenNeeded = "Choose when you need it.";
    setErrors(next);
    if (Object.keys(next).length) return showFirstError();

    setBusy(true);
    try {
      await api("/quotes", {
        method: "POST",
        body: { vendor: vendorId, service: serviceId || null, area, whenNeeded: when, details, photos: photos.map((p) => p.key) },
      });
      setSent(true);
    } catch (err) {
      if (err instanceof ApiError) setErrors({ ...err.fields, form: Object.keys(err.fields).length ? "" : err.message });
      else setErrors({ form: "Could not send the request. Please try again." });
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div className={cn(portalCard, "h-fit p-6 text-center")}>
        <CircleCheck className="mx-auto size-12 fill-primary text-white" />
        <h2 className="mt-3 text-[22px] font-extrabold text-ink">Quotation Request Sent</h2>
        <p className="mx-auto mt-1 max-w-md text-[15px] text-ink/80">
          {first} usually replies in {replyTime} with a rough price for <span className="font-semibold text-ink">{service?.title.toLowerCase()}</span>. The reply shows in My quotations.
        </p>
        <div className="mx-auto mt-5 grid max-w-sm gap-2">
          <Link href="/dashboard/quotes" className={primaryBtn}>
            <FileText className="size-4" /> See My Quotations
          </Link>
          <Link href="/vendors" className={outlineBtn}>Ask Other Professionals Too</Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className={cn(portalCard, "h-fit space-y-4 p-4 md:p-5")}>
      <div>
        <h1 className="text-[22px] font-extrabold text-ink max-lg:sr-only">Get a quotation from {first}</h1>
        <p className="text-[14px] text-ink/80 max-lg:rounded-xl max-lg:bg-mint max-lg:px-3 max-lg:py-2.5 max-lg:text-[13px] max-lg:text-ink/75">Free and no promise to book. You get a rough price range, not a fixed price.</p>
      </div>

      <div>
        <span className="mb-1 block text-[14px] font-bold text-ink">Service</span>
        <Dropdown value={serviceId} onChange={setServiceId} options={services.map((s) => ({ value: s.id, label: s.title }))} aria-label="Service" />
      </div>

      <label className="block">
        <span className="mb-1 block text-[14px] font-bold text-ink">What needs doing?</span>
        <textarea
          value={details}
          onChange={(e) => {
            setDetails(e.target.value);
            setErrors((x) => ({ ...x, details: "" }));
          }}
          rows={5}
          maxLength={800}
          placeholder="e.g. Two bathrooms need new taps and a shower. Pipes under the sink are old and leaking."
          className={cn("w-full rounded-lg border-2 bg-white px-3 py-2 text-[15px] text-ink outline-none focus:border-primary", errors.details ? "border-red-500" : "border-line")}
        />
        <span className="flex justify-between text-[12px]">
          <span className="font-semibold text-red-700">{errors.details}</span>
          <span className="text-ink/60">{details.length}/800</span>
        </span>
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <span className="mb-1 block text-[14px] font-bold text-ink">Your area</span>
          <Dropdown value={area} onChange={(v) => { setArea(v); setErrors((x) => ({ ...x, area: "" })); }} options={areas} placeholder="Choose area" aria-label="Your area" />
          {errors.area && <span className="mt-1 block text-[13px] font-semibold text-red-700">{errors.area}</span>}
        </div>
        <div>
          <span className="mb-1 block text-[14px] font-bold text-ink">When do you need it?</span>
          <Dropdown value={when} onChange={(v) => { setWhen(v); setErrors((x) => ({ ...x, whenNeeded: "" })); }} options={whenOptions} placeholder="Choose" aria-label="When do you need it" />
          {errors.whenNeeded && <span className="mt-1 block text-[13px] font-semibold text-red-700">{errors.whenNeeded}</span>}
        </div>
      </div>

      <div>
        <span className="mb-1 block text-[14px] font-bold text-ink">
          Photos <span className="font-normal text-ink/70">(optional, up to {MAX_PHOTOS})</span>
        </span>
        <PhotoPicker photos={photos} onChange={setPhotos} max={MAX_PHOTOS} hint={`Photos help ${first} give a closer price.`} />
        {errors.photos && <span className="mt-1 block text-[13px] font-semibold text-red-700">{errors.photos}</span>}
      </div>

      {errors.form && <p role="alert" className="text-[14px] font-semibold text-red-700">{errors.form}</p>}

      <button type="submit" disabled={busy} className={cn(primaryBtn, "h-12 w-full text-[15px] disabled:opacity-60")}>
        {busy ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} Send Quotation Request
      </button>
      <p className="text-center text-[12px] text-ink/70">Your phone number is not shared until you book.</p>
    </form>
  );
}
