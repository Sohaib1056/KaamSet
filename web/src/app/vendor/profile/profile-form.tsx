"use client";

import { useEffect, useState } from "react";
import { Briefcase, Camera, Check, Clock, Info, Loader2, MapPin, Plus, Store, UserRound } from "lucide-react";
import { Dropdown } from "@/components/dropdown";
import { PhoneField } from "@/components/phone-field";
import { Photo } from "@/components/photo";
import { LoadState } from "@/components/portal-ui";
import { PinMap, type Point } from "@/components/pin-map";
import { Field, inputClass } from "@/components/ui";
import { api, ApiError, uploadFile } from "@/lib/api";
import type { City } from "@/lib/catalog";
import { signIn, useSession } from "@/lib/session";
import { useApi } from "@/lib/use-api";
import { cn } from "@/lib/utils";
import { experienceChoices, experienceLabel, fromClock, possibleVisitTimes, toClock, visitHourChoices, visitHoursLabel, visitLabel, type FileRef, type VendorProfile } from "@/lib/vendor-api";
import type { VendorCategory } from "@/lib/vendor-api";
import { businessPlaces, hours, registeredChoices, teamSizes, weekDays } from "@/lib/vendor-portal";

const card = "rounded-2xl border-2 border-primary/20 bg-white p-4 shadow-[0_10px_26px_-16px_rgba(17,43,32,0.45)] max-lg:border max-lg:border-line md:p-5";
const field = cn(inputClass, "h-11 rounded-lg border-2 text-[15px]");
const ABOUT_MAX = 400;

/** Which part of the form shows each error the API can send. */
const errorFor: Record<string, string> = { workDays: "days", opensAt: "days", closesAt: "days", visitTimes: "visits", experienceYears: "category" };

export function ProfileForm() {
  const profile = useApi<VendorProfile>("/vendor/profile");
  const categories = useApi<VendorCategory[]>("/vendor/categories");
  const cities = useApi<City[]>("/cities");
  const error = profile.error ?? categories.error ?? cities.error;
  if (!profile.data || !categories.data || !cities.data) {
    return <LoadState error={error} onRetry={() => { profile.reload(); categories.reload(); cities.reload(); }} />;
  }
  const areas = cities.data.filter((c) => c.live).flatMap((c) => c.areas);
  const city = cities.data.find((c) => c.live)?.name ?? "";
  return <Editor initial={profile.data} categories={categories.data} areas={areas} city={city} onSaved={profile.setData} />;
}

function Editor({ initial: a, categories, areas, city, onSaved }: { initial: VendorProfile; categories: VendorCategory[]; areas: string[]; city: string; onSaved: (p: VendorProfile) => void }) {
  const { session } = useSession();
  const [type, setType] = useState<"individual" | "business">(a.business ? "business" : "individual");
  const [name, setName] = useState(a.name);
  const [business, setBusiness] = useState(a.business ?? "");
  const [teamSize, setTeamSize] = useState(teamSizes.find((t) => t.id === a.teamSize)?.label ?? "");
  const [place, setPlace] = useState(businessPlaces.find((p) => p.id === a.businessPlace)?.label ?? "");
  const [registered, setRegistered] = useState<string>(a.registered ? registeredChoices[0] : registeredChoices[1]);
  const [category, setCategory] = useState(a.category ?? categories[0]?.slug ?? "");
  const [experience, setExperience] = useState<string>(experienceLabel(a.experienceYears));
  const [about, setAbout] = useState(a.about);
  const [whatsapp, setWhatsapp] = useState(a.whatsapp ?? "");
  const [picked, setPicked] = useState<string[]>(a.areas);
  const [newArea, setNewArea] = useState("");
  const [location, setLocation] = useState<Point | null>(a.location);
  // The list, plus any area the vendor typed in that is not on it yet.
  const shownAreas = [...areas, ...picked.filter((p) => !areas.includes(p))];

  /** Adds a typed area: picks the listed one when the name matches, whatever the case. */
  function addArea() {
    const typed = newArea.trim().replace(/\s+/g, " ");
    if (typed.length < 2) return setErrors((x) => ({ ...x, areas: "Write the area name" }));
    if (!/^[\p{L}\p{N}][\p{L}\p{N} .'-]*$/u.test(typed)) return setErrors((x) => ({ ...x, areas: "Use letters and numbers only in the area name" }));
    const name = shownAreas.find((ar) => ar.toLowerCase() === typed.toLowerCase()) ?? typed.replace(/(^|\s)(\p{Ll})/gu, (_, gap: string, l: string) => gap + l.toUpperCase());
    setPicked((p) => (p.includes(name) ? p : [...p, name]));
    setNewArea("");
    setErrors((x) => {
      const rest = { ...x };
      delete rest.areas;
      return rest;
    });
  }
  const [days, setDays] = useState<string[]>(a.workDays);
  const [from, setFrom] = useState(toClock(a.opensAt));
  const [to, setTo] = useState(toClock(a.closesAt));
  const [visits, setVisits] = useState<string[]>(a.visitTimes);
  const [visitLength, setVisitLength] = useState(visitHoursLabel(a.visitHours));
  const visitHours = Number(visitLength.split(" ")[0]) || 2;
  // Visits must fit inside working hours; changing the hours or the visit length drops the ones that no longer fit.
  const possible = possibleVisitTimes(fromClock(from), fromClock(to), visitHours);
  const chosenVisits = visits.filter((t) => possible.includes(t));
  const [photo, setPhoto] = useState<FileRef | null>(a.photo);
  const [uploading, setUploading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!saved) return;
    const t = setTimeout(() => setSaved(false), 3000);
    return () => clearTimeout(t);
  }, [saved]);

  const toggle = (list: string[], set: (v: string[]) => void, v: string) => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  function show(err: Record<string, string>) {
    setErrors(err);
    const first = Object.keys(err)[0];
    if (first) document.getElementById(first)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  async function choosePhoto(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    setErrors((cur) => Object.fromEntries(Object.entries(cur).filter(([k]) => k !== "photo")));
    try {
      setPhoto(await uploadFile(file));
    } catch (e) {
      setErrors((cur) => ({ ...cur, photo: e instanceof ApiError ? e.message : "Could not upload the photo. Please try again." }));
    } finally {
      setUploading(false);
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (name.trim().length < 2) err.name = "Enter your full name";
    if (type === "business" && business.trim().length < 2) err.business = "Enter your business name";
    if (type === "business" && !teamSize) err.teamSize = "Choose how many people work in your business";
    if (type === "business" && !place) err.businessPlace = "Choose where your business works from";
    if (about.trim().length < 30) err.about = "Write at least 30 characters about your work";
    if (!picked.length) err.areas = "Choose at least one area";
    if (!days.length) err.days = "Choose at least one working day";
    if (hours.indexOf(to) <= hours.indexOf(from)) err.days = "Closing time must be after opening time";
    else if (!possible.length) err.days = `Keep at least ${visitHoursLabel(visitHours)} between opening and closing, the length of one visit`;
    else if (!chosenVisits.length) err.visits = "Choose at least one visit time";
    if (Object.keys(err).length) return show(err);

    setSaving(true);
    try {
      const next = await api<VendorProfile>("/vendor/profile", {
        method: "PUT",
        body: {
          name: name.trim(),
          business: type === "business" ? business.trim() : null,
          teamSize: type === "business" ? (teamSizes.find((t) => t.label === teamSize)?.id ?? null) : null,
          businessPlace: type === "business" ? (businessPlaces.find((p) => p.label === place)?.id ?? null) : null,
          registered: type === "business" && registered === registeredChoices[0],
          category,
          experienceYears: experienceChoices.find((c) => c.label === experience)?.years ?? 0,
          about: about.trim(),
          whatsapp: whatsapp.trim(),
          // The home area (first saved) stays first, so it stays the home area.
          areas: [...picked].sort((x, y) => Number(y === a.areas[0]) - Number(x === a.areas[0])),
          location,
          workDays: weekDays.filter((d) => days.includes(d)),
          opensAt: fromClock(from),
          closesAt: fromClock(to),
          visitHours,
          visitTimes: chosenVisits,
          photo: photo?.key ?? null,
          takingWork: a.takingWork,
        },
      });
      onSaved(next);
      // The top bar shows the new name and photo at once.
      if (session) signIn({ ...session, name: next.name, photo: next.photo?.url ?? null });
      setErrors({});
      setSaved(true);
    } catch (e) {
      if (e instanceof ApiError && Object.keys(e.fields).length) {
        show(Object.fromEntries(Object.entries(e.fields).map(([k, v]) => [errorFor[k] ?? k.split(".")[0], v])));
      } else {
        show({ form: e instanceof ApiError ? e.message : "Could not save. Please try again." });
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} noValidate className="mx-auto max-w-[1180px]">
      <div className="mb-4 max-lg:hidden">
        <h2 className="text-[26px] font-extrabold tracking-tight text-ink">Your Profile</h2>
        <p className="text-[14px] text-muted">Customers see these details on your public profile.</p>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_280px]">
        <div className="space-y-4">
          {/* Account type and basic details */}
          <section className={card}>
            <SectionTitle icon={UserRound} title="Basic Details" />
            <div className="mt-4 grid grid-cols-2 gap-3" role="radiogroup" aria-label="Account type">
              {(
                [
                  { id: "individual", label: "Individual", hint: "I work on my own", icon: UserRound },
                  { id: "business", label: "Business", hint: "Shop, team or company", icon: Store },
                ] as const
              ).map(({ id, label, hint, icon: Icon }) => {
                const on = type === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setType(id)}
                    className={cn("flex items-center gap-3 rounded-xl border-2 p-3 text-left transition", on ? "border-primary bg-mint" : "border-line hover:border-primary/40")}
                  >
                    <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", on ? "bg-primary text-white" : "bg-gray-100 text-ink/70")}>
                      <Icon className="size-4" />
                    </span>
                    <span>
                      <span className={cn("block text-[14px] font-bold", on ? "text-primary" : "text-ink")}>{label}</span>
                      <span className="block text-xs text-muted">{hint}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-[12px] text-ink/70">Customers see “Individual” or “Business” on your profile and in search.</p>

            <div className="mt-5 grid gap-4 md:grid-cols-2">
              <div id="name">
                <Field label="Full name" error={errors.name}>
                  <input value={name} onChange={(e) => setName(e.target.value)} className={field} autoComplete="name" />
                </Field>
              </div>
              {type === "business" && (
                <div id="business">
                  <Field label="Business name" error={errors.business}>
                    <input value={business} onChange={(e) => setBusiness(e.target.value)} className={field} placeholder="Aslam Plumbing" />
                  </Field>
                </div>
              )}
              {type === "business" && (
                <>
                  <div id="teamSize">
                    <Field label="People in your team" error={errors.teamSize}>
                      <Dropdown value={teamSize} onChange={setTeamSize} options={teamSizes.map((t) => t.label)} placeholder="Choose team size" aria-label="People in your team" />
                    </Field>
                  </div>
                  <div id="businessPlace">
                    <Field label="Works from" error={errors.businessPlace}>
                      <Dropdown value={place} onChange={setPlace} options={businessPlaces.map((p) => p.label)} placeholder="Choose a place" aria-label="Works from" />
                    </Field>
                  </div>
                  <Field label="Registered business" hint="We check this when you get verified.">
                    <Dropdown value={registered} onChange={setRegistered} options={[...registeredChoices]} aria-label="Registered business" />
                  </Field>
                </>
              )}
              <PhoneField phone={a.phone} hint="Customers see it only after you accept a booking." />
              <Field label="WhatsApp number (optional)" error={errors.whatsapp}>
                <input id="whatsapp" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} type="tel" inputMode="tel" placeholder="0300 1234567" className={field} />
              </Field>
            </div>
          </section>

          {/* Work */}
          <section className={card}>
            <SectionTitle icon={Briefcase} title="Your Work" />
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div id="category">
                <span className="mb-1.5 block text-sm font-semibold text-ink">Main service</span>
                <Dropdown value={category} onChange={setCategory} options={categories.map((c) => ({ value: c.slug, label: c.shown ? c.name : `${c.name} (new, not shown to customers yet)` }))} aria-label="Main service" />
              </div>
              <div>
                <span className="mb-1.5 block text-sm font-semibold text-ink">Experience</span>
                <Dropdown value={experience} onChange={setExperience} options={experienceChoices.map((c) => c.label)} aria-label="Experience" />
              </div>
            </div>
            <div id="about" className="mt-4">
              <Field label="About you" error={errors.about}>
                <textarea
                  value={about}
                  onChange={(e) => setAbout(e.target.value.slice(0, ABOUT_MAX))}
                  rows={5}
                  placeholder="What work do you do, and why should customers choose you?"
                  className={cn(field, "h-auto resize-y py-3 leading-6")}
                />
              </Field>
              <p className="mt-1 text-right text-xs text-muted">
                {about.length} / {ABOUT_MAX}
              </p>
            </div>
          </section>

          {/* Areas */}
          <section id="areas" className={card}>
            <SectionTitle icon={MapPin} title="Areas You Serve" subtitle="Gujranwala. Customers in these areas will find you." />
            <div className="mt-4 flex flex-wrap gap-2">
              {shownAreas.map((ar) => (
                <Chip key={ar} on={picked.includes(ar)} onClick={() => toggle(picked, setPicked, ar)}>
                  {ar}
                </Chip>
              ))}
            </div>
            <div className="mt-4 flex gap-2">
              <input
                value={newArea}
                onChange={(e) => setNewArea(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addArea();
                  }
                }}
                maxLength={60}
                placeholder="Area not on the list? Write it here"
                aria-label="Add another area"
                className={cn(field, "min-w-0 flex-1")}
              />
              <button
                type="button"
                onClick={addArea}
                className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-lg border-2 border-primary px-4 text-[15px] font-semibold text-primary transition hover:bg-primary/5"
              >
                <Plus className="size-4" /> Add
              </button>
            </div>
            {errors.areas && <p className="mt-2 text-sm font-medium text-danger">{errors.areas}</p>}
          </section>

          {/* Shop or work base */}
          <section id="location" className={cn(card, "scroll-mt-24")}>
            <SectionTitle icon={MapPin} title="Your Shop or Work Location" subtitle="Put the pin on your shop or office. Customers see it on your profile and can get directions to visit you." />
            {/* The map follows the area added last. */}
            <PinMap value={location} focus={picked.length ? `${picked.at(-1)}, ${city}` : undefined} onChange={setLocation} className="mt-4" />
            {errors.location && <p className="mt-2 text-sm font-medium text-danger">{errors.location}</p>}
          </section>

          {/* Hours */}
          <section id="hours" className={cn(card, "scroll-mt-24")}>
            <SectionTitle icon={Clock} title="Working Days and Hours" />
            <div id="days" className="mt-4 flex flex-wrap gap-2">
              {weekDays.map((d) => (
                <Chip key={d} on={days.includes(d)} onClick={() => toggle(days, setDays, d)} className="w-14 justify-center">
                  {d}
                </Chip>
              ))}
            </div>
            <div className="mt-4 grid max-w-md grid-cols-2 gap-3">
              <div>
                <span className="mb-1.5 block text-sm font-semibold text-ink">From</span>
                <Dropdown value={from} onChange={setFrom} options={hours} aria-label="Opening time" />
              </div>
              <div>
                <span className="mb-1.5 block text-sm font-semibold text-ink">To</span>
                <Dropdown value={to} onChange={setTo} options={hours} aria-label="Closing time" />
              </div>
            </div>
            {errors.days && <p className="mt-2 text-sm font-medium text-danger">{errors.days}</p>}

            <div id="visits" className="mt-5 border-t-2 border-line pt-4">
              <p className="text-sm font-semibold text-ink">Visit times</p>
              <p className="text-[13px] text-ink/80">Choose how long one visit takes, then the times customers can book on your working days.</p>
              <div className="mt-3 max-w-[220px]">
                <span className="mb-1.5 block text-sm font-semibold text-ink">Each visit takes</span>
                <Dropdown value={visitLength} onChange={setVisitLength} options={visitHourChoices} aria-label="Each visit takes" />
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {possible.map((t) => (
                  <Chip key={t} on={chosenVisits.includes(t)} onClick={() => toggle(chosenVisits, setVisits, t)}>
                    {visitLabel(t, visitHours)}
                  </Chip>
                ))}
              </div>
              {errors.visits && <p className="mt-2 text-sm font-medium text-danger">{errors.visits}</p>}
            </div>
          </section>
        </div>

        {/* Side column */}
        {/* Phones: the photo card is the green top of the screen, as in an app profile */}
        <aside className="space-y-4 max-xl:order-first xl:sticky xl:top-20 xl:self-start">
          <section className={cn(card, "text-center", "max-lg:-mx-4 max-lg:-mt-4 max-lg:rounded-none max-lg:rounded-b-[28px] max-lg:border-0 max-lg:bg-forest max-lg:pb-6 max-lg:text-white max-lg:shadow-none md:max-lg:-mx-6")}>
            <div className="relative mx-auto size-24 overflow-hidden rounded-full border-4 border-mint bg-mint max-lg:border-white/20">
              {photo ? (
                <Photo key={photo.url} src={photo.url} alt="Your profile photo" fill unoptimized className="object-cover" />
              ) : (
                <span className="grid size-full place-items-center text-[34px] font-extrabold text-primary">
                  {(type === "business" ? business : name).trim().charAt(0).toUpperCase() || "K"}
                </span>
              )}
            </div>
            <p className="mt-3 font-bold text-ink max-lg:text-[19px] max-lg:font-extrabold max-lg:text-white">{type === "business" ? business || "Your business" : name || "Your name"}</p>
            <p className="text-sm text-muted max-lg:text-white/75">{categories.find((c) => c.slug === category)?.name}</p>
            <label className="mt-3 inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-line px-4 text-sm font-semibold text-ink transition hover:border-primary hover:text-primary max-lg:rounded-full max-lg:border-0 max-lg:bg-white max-lg:text-forest">
              {uploading ? <Loader2 className="size-4 animate-spin" /> : <Camera className="size-4" />} {uploading ? "Uploading…" : photo ? "Change photo" : "Upload photo"}
              <input
                id="photo"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                disabled={uploading}
                onChange={(e) => {
                  void choosePhoto(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
            {errors.photo && <p className="mt-2 text-sm font-medium text-danger max-lg:rounded-lg max-lg:bg-white max-lg:px-3 max-lg:py-1.5">{errors.photo}</p>}
            <p className="mt-2 text-xs text-muted max-lg:text-white/65">A clear photo of your face or shop logo. JPG, PNG or WebP, up to 5 MB.</p>
          </section>

          <section className="rounded-xl bg-mint p-4 max-lg:hidden">
            <p className="flex items-center gap-2 font-bold text-ink">
              <Info className="size-5 text-primary" /> Tips
            </p>
            <ul className="mt-2 space-y-1.5 text-sm text-ink/80">
              <li>Use your real name and photo.</li>
              <li>Say what you are best at in the first line.</li>
              <li>Choose only the areas you can reach on time.</li>
            </ul>
          </section>
        </aside>
      </div>

      {/* Save bar */}
      <div className="sticky bottom-20 max-lg:bottom-[calc(72px+env(safe-area-inset-bottom))] z-20 mt-4 flex items-center justify-end gap-3 rounded-xl border border-primary/15 bg-white/95 p-3 shadow-[0_10px_30px_-12px_rgba(17,43,32,0.35)] backdrop-blur lg:bottom-4">
        {errors.form ? (
          <p id="form" role="alert" className="mr-auto text-sm font-semibold text-danger">{errors.form}</p>
        ) : (
          <p role="status" className={cn("flex items-center gap-1.5 text-sm font-semibold text-primary transition", saved ? "opacity-100" : "opacity-0")}>
            <Check className="size-4" /> {a.slug ? "Changes saved" : "Profile saved"}
          </p>
        )}
        <button
          type="submit"
          disabled={saving || uploading}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-6 text-[14px] font-bold text-white transition hover:bg-primary-hover disabled:opacity-60"
        >
          {saving && <Loader2 className="size-4 animate-spin" />} Save Changes
        </button>
      </div>
    </form>
  );
}

function SectionTitle({ icon: Icon, title, subtitle }: { icon: typeof Clock; title: string; subtitle?: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-mint text-primary">
        <Icon className="size-4" />
      </span>
      <div>
        <h3 className="text-[18px] font-extrabold tracking-tight text-ink">{title}</h3>
        {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
      </div>
    </div>
  );
}

function Chip({ on, onClick, className, children }: { on: boolean; onClick: () => void; className?: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-full border-2 px-3.5 text-[14px] font-semibold transition",
        on ? "border-primary bg-primary text-white" : "border-line bg-white text-ink hover:border-primary/40",
        className,
      )}
    >
      {on && <Check className="size-4" />}
      {children}
    </button>
  );
}
