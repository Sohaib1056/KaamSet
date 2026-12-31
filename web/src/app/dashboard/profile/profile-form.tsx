"use client";

import { useState } from "react";
import Link from "next/link";
import { Bell, CircleCheck, Loader2, Lock, Mail, MapPin, ShieldCheck, UserRound } from "lucide-react";
import { PinMap, type Point } from "@/components/pin-map";
import { PhoneField } from "@/components/phone-field";
import { AccountSecurity } from "@/components/account-security";
import { CardTitle, LoadState, portalCard, primaryBtn } from "@/components/portal-ui";
import { Avatar } from "@/components/portal-shell";
import { api, ApiError } from "@/lib/api";
import { signIn, signOutTo, useSession } from "@/lib/session";
import { useApi } from "@/lib/use-api";
import { cn, showFirstError } from "@/lib/utils";

type Alerts = { booking: boolean; chat: boolean; offers: boolean };
type CustomerProfile = { name: string; email: string; phone: string | null; location: Point | null; alerts: Alerts };

const input = "h-11 w-full rounded-lg border-2 border-line bg-white px-3 text-[15px] text-ink outline-none focus:border-primary";
const label = "mb-1 block text-[14px] font-bold text-ink";

const alerts = [
  { key: "booking", title: "Booking updates", text: "When a professional accepts, changes or finishes a job." },
  { key: "chat", title: "New messages", text: "When a professional replies to you." },
  { key: "offers", title: "Replies to my needs", text: "When a professional replies with a price to something you posted." },
] as const;

export function ProfileForm() {
  const profile = useApi<CustomerProfile>("/customer/profile");
  if (!profile.data) return <LoadState error={profile.error} onRetry={profile.reload} />;
  return <Editor initial={profile.data} onSaved={profile.setData} />;
}

function Editor({ initial, onSaved }: { initial: CustomerProfile; onSaved: (p: CustomerProfile) => void }) {
  const { session } = useSession();
  const [shownName, setName] = useState(initial.name);
  const [location, setLocation] = useState<Point | null>(initial.location);
  const [on, setOn] = useState<Alerts>(initial.alerts);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (shownName.trim().length < 3) next.name = "Enter your full name";
    setErrors(next);
    if (Object.keys(next).length) return showFirstError();

    setSaving(true);
    try {
      const saved = await api<CustomerProfile>("/customer/profile", {
        method: "PUT",
        body: { name: shownName.trim(), location, alerts: on },
      });
      onSaved(saved);
      setName(saved.name);
      if (session) signIn({ ...session, name: saved.name });
      setDone(true);
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fields).length) setErrors(Object.fromEntries(Object.entries(err.fields).map(([k, v]) => [k.split(".")[0]!, v])));
      else setErrors({ form: err instanceof ApiError ? err.message : "Could not save. Please try again." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} noValidate className="space-y-4" onChange={() => setDone(false)}>
      {/* Phones: who is signed in, as the top of an app profile */}
      <section className="-mx-4 -mt-4 rounded-b-[28px] bg-forest px-4 pb-6 pt-5 text-center text-white md:-mx-6 lg:hidden">
        <div className="flex justify-center">
          <Avatar name={shownName || "You"} photo={session?.photo} className="size-20 text-[24px] ring-4 ring-white/20" />
        </div>
        <p className="mt-3 truncate text-[19px] font-extrabold">{shownName || "Your name"}</p>
        <p className="truncate text-[13px] text-white/75">{initial.email}</p>
      </section>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="space-y-4">
          <section className={cn(portalCard, "p-4 md:p-5")}>
            <CardTitle icon={UserRound} title="Your Details" />
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className={label}>Full name</span>
                <input value={shownName} onChange={(e) => setName(e.target.value)} placeholder="Ali Raza" className={cn(input, errors.name && "border-danger")} />
                {errors.name && <span className="mt-1 block text-[13px] font-semibold text-danger">{errors.name}</span>}
              </label>
              <div>
                <span className={label}>Email</span>
                <div className="flex h-11 min-w-0 items-center gap-2 rounded-lg border-2 border-line bg-gray-50 px-3 text-[15px] text-ink">
                  <Mail className="size-4 shrink-0 text-ink/60" /> <span className="truncate">{initial.email}</span>
                  <Lock className="ml-auto size-4 shrink-0 text-ink/50" />
                </div>
                <span className="mt-1 block text-[12px] text-ink/70">You sign in with this email. To change it, contact support.</span>
              </div>
              <PhoneField phone={initial.phone} hint="Professionals see it only after they accept your booking." />
            </div>
          </section>

          <section className={cn(portalCard, "p-4 md:p-5")}>
            <CardTitle icon={ShieldCheck} title="Password and Devices" subtitle="Change your password, or sign out a phone you lost." />
            <AccountSecurity />
          </section>

          <section className={cn(portalCard, "p-4 md:p-5")}>
            <CardTitle icon={MapPin} title="Location" subtitle="Put the pin on your home. We use it to show the best professionals near you. Private: nobody else sees your pin." />
            <div className="mt-4">
              <span className={label}>Location</span>
              <PinMap value={location} onChange={(p) => { setLocation(p); setDone(false); }} />
              {errors.location && <span className="mt-1 block text-[13px] font-semibold text-danger">{errors.location}</span>}
            </div>
          </section>
        </div>

        <div className="space-y-4">
          <section className={cn(portalCard, "p-4 md:p-5")}>
            <CardTitle icon={Bell} title="Email Alerts" />
            <ul className="mt-3 divide-y-2 divide-line">
              {alerts.map((a) => (
                <li key={a.key} className="flex items-center gap-3 py-3">
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-bold text-ink">{a.title}</span>
                    <span className="block text-[13px] text-ink/80">{a.text}</span>
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={on[a.key]}
                    aria-label={a.title}
                    onClick={() => {
                      setOn((x) => ({ ...x, [a.key]: !x[a.key] }));
                      setDone(false);
                    }}
                    className={cn("relative h-6 w-11 shrink-0 rounded-full transition", on[a.key] ? "bg-primary" : "bg-gray-300")}
                  >
                    <span className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow transition-all", on[a.key] ? "left-[22px]" : "left-0.5")} />
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section className={cn(portalCard, "flex flex-col items-start gap-3 p-4 md:p-5")}>
            <ShieldCheck className="size-6 shrink-0 text-primary" />
            <p className="flex-1 text-[14px] text-ink/80">
              Want to close your account? <Link href="/contact" className="font-bold text-primary hover:underline">Contact support</Link> and we will remove your details.
            </p>
            <button type="button" onClick={() => signOutTo("/")} className="h-10 rounded-lg border-2 border-line px-4 text-[14px] font-semibold text-ink hover:border-danger hover:text-danger">
              Sign Out
            </button>
          </section>
        </div>
      </div>

      <div className="sticky bottom-20 max-lg:bottom-[calc(72px+env(safe-area-inset-bottom))] z-20 flex items-center justify-end gap-3 rounded-2xl border-2 border-primary/20 bg-white/95 p-3 backdrop-blur lg:bottom-4">
        {errors.form && <span role="alert" className="mr-auto text-[14px] font-semibold text-danger">{errors.form}</span>}
        {done && (
          <span role="status" className="mr-auto inline-flex items-center gap-1.5 text-[14px] font-semibold text-primary">
            <CircleCheck className="size-5" /> Saved
          </span>
        )}
        <button type="submit" disabled={saving} className={cn(primaryBtn, "inline-flex items-center gap-2")}>
          {saving && <Loader2 className="size-4 animate-spin" />} Save Changes
        </button>
      </div>
    </form>
  );
}
