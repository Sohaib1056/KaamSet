"use client";

import { useState } from "react";
import { CircleCheck, Crown, Globe, History, Plus, ShieldCheck, Trash2, UserPlus, Users } from "lucide-react";
import { Dropdown } from "@/components/dropdown";
import { CardTitle, LoadState, outlineBtn, portalCard, primaryBtn } from "@/components/portal-ui";
import { SettingRow, Toggle, settingInput } from "@/components/settings-ui";
import { ApiError, api } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import { errorText, stampLabel, type AuditEntry, type SiteSettings, type TeamMember, type TeamRole as Role } from "@/lib/admin-api";
import { cn, showFirstError } from "@/lib/utils";
import { AccountSecurity } from "@/components/account-security";

const roleText: Record<Role, string> = {
  Owner: "Everything, including plans, prices and the team",
  Support: "Customers, vendors and complaints",
  Checks: "Verification and service approvals only",
};

const phoneOk = (p: string) => /^03\d{9}$/.test(p.replace(/[\s-]/g, ""));

export function AdminSettings() {
  const { data, error, reload } = useApi<SiteSettings>("/admin/settings");
  if (!data) return <LoadState error={error} onRetry={reload} />;
  return <Settings initial={data} />;
}

function Settings({ initial }: { initial: SiteSettings }) {
  const [contact, setContact] = useState(initial.contact);
  const [prices, setPrices] = useState({ Verified: String(initial.prices.verified), Featured: String(initial.prices.featured), Boost: String(initial.prices.boost) });
  const [newVendors, setNewVendors] = useState(initial.vendorSignupOpen);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState("");

  const edit = <K extends string>(set: React.Dispatch<React.SetStateAction<Record<K, string>>>, key: K) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    set((x) => ({ ...x, [key]: v }));
    setErrors((x) => ({ ...x, [key]: "" }));
    setSaved(false);
  };

  async function save() {
    const e: Record<string, string> = {};
    if (!phoneOk(contact.phone)) e.phone = "Use a mobile number like 0300 1234567.";
    if (!phoneOk(contact.whatsapp)) e.whatsapp = "Use a mobile number like 0300 1234567.";
    if (!/^\S+@\S+\.\S+$/.test(contact.email)) e.email = "Enter a valid email.";
    if (contact.address.trim().length < 5) e.address = "Enter the office area.";
    (Object.keys(prices) as (keyof typeof prices)[]).forEach((k) => {
      const n = Number(prices[k]);
      if (!Number.isInteger(n) || n < 100 || n > 100000) e[k] = "Enter a whole amount between 100 and 100,000.";
    });
    if (Number(prices.Featured) <= Number(prices.Verified)) e.Featured = "Featured should cost more than Verified.";
    setErrors(e);
    setFailed("");
    if (Object.keys(e).length) return showFirstError();
    setBusy(true);
    try {
      const next = await api<SiteSettings>("/admin/settings", {
        method: "PUT",
        body: {
          contact: { ...contact, address: contact.address.trim() },
          prices: { verified: Number(prices.Verified), featured: Number(prices.Featured), boost: Number(prices.Boost) },
          vendorSignupOpen: newVendors,
        },
      });
      setContact(next.contact);
      setSaved(true);
    } catch (err) {
      setFailed(errorText(err));
      // "contact.phone: ..." from the API: mark the field.
      if (err instanceof ApiError && err.fields) {
        setErrors(Object.fromEntries(Object.entries(err.fields).map(([k, v]) => [k.split(".").pop()!, String(v)])));
      }
    } finally {
      setBusy(false);
    }
  }

  const err = (k: string) => errors[k] && <span className="mt-1 block text-[13px] font-semibold text-red-700">{errors[k]}</span>;

  return (
    <div className="space-y-4">
      {/* Contact details */}
      <section className={cn(portalCard, "p-4 md:p-5")}>
        <CardTitle icon={Globe} title="Website Contact Details" subtitle="Shown on the website's Contact page. Phone and WhatsApp open a call or chat." />
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {(
            [
              ["phone", "Phone", "tel"],
              ["whatsapp", "WhatsApp", "tel"],
              ["email", "Email", "email"],
              ["address", "Office area", "text"],
            ] as const
          ).map(([k, label, type]) => (
            <label key={k} className="block">
              <span className="mb-1 block text-[14px] font-bold text-ink">{label}</span>
              <input type={type} value={contact[k]} onChange={edit(setContact, k)} className={cn(settingInput, errors[k] && "border-red-500")} />
              {err(k)}
            </label>
          ))}
        </div>
      </section>

      {/* Plan prices */}
      <section className={cn(portalCard, "p-4 md:p-5")}>
        <CardTitle icon={Crown} title="Plan Prices" subtitle="Vendors pay outside the app. You switch plans on by hand." />
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {(
            [
              ["Verified", "a month"],
              ["Featured", "a month"],
              ["Boost", "a week, per service"],
            ] as const
          ).map(([k, per]) => (
            <label key={k} className="block">
              <span className="mb-1 block text-[14px] font-bold text-ink">{k === "Boost" ? "Boost a service" : `${k} plan`}</span>
              <span className="flex items-center gap-2">
                <span className="text-[14px] font-bold text-ink/70">PKR</span>
                <input inputMode="numeric" value={prices[k]} onChange={edit(setPrices, k)} className={cn(settingInput, errors[k] && "border-red-500")} />
              </span>
              <span className="mt-1 block text-[12px] text-ink/70">{per}</span>
              {err(k)}
            </label>
          ))}
        </div>
        <p className="mt-3 rounded-lg bg-gray-50 p-3 text-[13px] text-ink/80">Basic stays free. New prices apply to new requests; vendors on a plan keep their price until it ends.</p>
        <ul className="mt-2">
          <SettingRow title="Accept new vendor sign ups" text="Turn off to pause new vendors joining for a while.">
            <Toggle on={newVendors} onChange={(v) => { setNewVendors(v); setSaved(false); }} label="Accept new vendor sign ups" />
          </SettingRow>
        </ul>
      </section>

      <Team />
      <Security />
      <AuditLog />

      <div className="sticky bottom-20 z-20 flex items-center justify-end gap-3 rounded-2xl border-2 border-primary/20 bg-white/95 p-3 backdrop-blur lg:bottom-4">
        {saved && (
          <span role="status" className="mr-auto inline-flex items-center gap-1.5 text-[14px] font-semibold text-primary">
            <CircleCheck className="size-5" /> Settings saved
          </span>
        )}
        {Object.values(errors).some(Boolean) ? (
          <span className="mr-auto text-[14px] font-semibold text-red-700">Fix the marked fields.</span>
        ) : (
          failed && <span className="mr-auto text-[14px] font-semibold text-red-700">{failed}</span>
        )}
        <button type="button" disabled={busy} onClick={save} className={cn(primaryBtn, "disabled:opacity-50")}>Save Settings</button>
      </div>
    </div>
  );
}

function Team() {
  const { data, setData, error: loadError, reload } = useApi<TeamMember[]>("/admin/team");
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", phone: "", role: "Support" as Role });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [removing, setRemoving] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  if (!data) return <LoadState error={loadError} onRetry={reload} />;
  const team = data;

  async function change(run: () => Promise<TeamMember[]>, message: string) {
    setBusy(true);
    setError("");
    try {
      setData(await run());
      setNotice(message);
      return true;
    } catch (e) {
      setError(errorText(e));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function add() {
    if (form.name.trim().length < 3) return setError("Enter the full name.");
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) return setError("Enter their email. They sign in with it.");
    if (form.phone.trim() && !phoneOk(form.phone)) return setError("Use a mobile number like 0300 1234567, or leave it empty.");
    const body = { name: form.name.trim(), email: form.email.trim(), role: form.role.toLowerCase(), ...(form.phone.trim() && { phone: form.phone.trim() }) };
    const ok = await change(
      () => api<TeamMember[]>("/admin/team", { method: "POST", body }),
      `${body.name} added. Ask them to open the admin sign in page and use "Forgot password" to set their own password.`,
    );
    if (ok) {
      setForm({ name: "", email: "", phone: "", role: "Support" });
      setAdding(false);
    }
  }

  return (
    <section className={cn(portalCard, "p-4 md:p-5")}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <CardTitle icon={Users} title="Admin Team" subtitle="Who can open this portal, and what they can do." />
        {!adding && (
          <button type="button" onClick={() => setAdding(true)} className={outlineBtn}>
            <UserPlus className="size-4" /> Add Admin
          </button>
        )}
      </div>
      {notice && <p role="status" className="mt-3 flex items-center gap-1.5 text-[14px] font-semibold text-primary"><CircleCheck className="size-4" /> {notice}</p>}

      {adding && (
        <div className="mt-3 space-y-3 rounded-xl border-2 border-primary/30 bg-mint/40 p-3">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1fr_1fr_1fr_160px]">
            <label className="block">
              <span className="mb-1 block text-[13px] font-bold text-ink">Full name</span>
              <input value={form.name} onChange={(e) => { setForm((f) => ({ ...f, name: e.target.value })); setError(""); }} className={settingInput} />
            </label>
            <label className="block">
              <span className="mb-1 block text-[13px] font-bold text-ink">Email</span>
              <input type="email" value={form.email} onChange={(e) => { setForm((f) => ({ ...f, email: e.target.value })); setError(""); }} placeholder="name@example.com" className={settingInput} />
            </label>
            <label className="block">
              <span className="mb-1 block text-[13px] font-bold text-ink">Mobile number <span className="font-normal text-ink/70">(optional)</span></span>
              <input type="tel" value={form.phone} onChange={(e) => { setForm((f) => ({ ...f, phone: e.target.value })); setError(""); }} placeholder="0300 1234567" className={settingInput} />
            </label>
            <div>
              <span className="mb-1 block text-[13px] font-bold text-ink">Role</span>
              <Dropdown value={form.role} onChange={(v) => setForm((f) => ({ ...f, role: v as Role }))} options={["Owner", "Support", "Checks"]} aria-label="Role" />
            </div>
          </div>
          <p className="text-[12px] text-ink/75">{roleText[form.role]}.</p>
          {error && <p className="text-[13px] font-semibold text-red-700">{error}</p>}
          <div className="flex gap-2">
            <button type="button" onClick={() => { setAdding(false); setError(""); }} className={outlineBtn}>Cancel</button>
            <button type="button" disabled={busy} onClick={add} className={primaryBtn}><Plus className="size-4" /> Add to Team</button>
          </div>
        </div>
      )}

      {!adding && error && <p className="mt-3 text-[13px] font-semibold text-red-700">{error}</p>}
      <ul className="mt-3 divide-y-2 divide-line">
        {team.map((a) => (
          <li key={a.id} className="flex flex-wrap items-center gap-3 py-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-[13px] font-bold text-white">
              {a.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-bold text-ink">
                {a.name} {a.you && <span className="text-[12px] font-semibold text-ink/70">(you)</span>}
              </span>
              <span className="block text-[13px] text-ink/80">{a.email}{a.phone && ` · ${a.phone}`} · {roleText[a.role]}</span>
            </span>
            <span className={cn("rounded-full px-2.5 py-0.5 text-[12px] font-bold", a.role === "Owner" ? "bg-brand/20 text-forest" : "bg-gray-100 text-ink/80")}>{a.role}</span>
            {!a.you &&
              (removing === a.id ? (
                <span className="flex gap-2">
                  <button type="button" onClick={() => setRemoving(null)} className={cn(outlineBtn, "h-9 px-3")}>Keep</button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      await change(() => api<TeamMember[]>(`/admin/team/${a.id}`, { method: "DELETE" }), `${a.name} can no longer open the admin portal.`);
                      setRemoving(null);
                    }}
                    className="inline-flex h-9 items-center rounded-lg bg-red-600 px-3 text-[14px] font-bold text-white hover:bg-red-700"
                  >
                    Remove
                  </button>
                </span>
              ) : (
                <button type="button" onClick={() => setRemoving(a.id)} aria-label={`Remove ${a.name}`} className="grid size-9 place-items-center rounded-lg text-ink/60 hover:bg-red-50 hover:text-red-700">
                  <Trash2 className="size-4" />
                </button>
              ))}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Security() {
  return (
    <section className={cn(portalCard, "p-4 md:p-5")}>
      <CardTitle icon={ShieldCheck} title="Security" subtitle="Admins sign in with email and password. A 6 digit code is emailed only when someone resets a password." />
      <AccountSecurity />
    </section>
  );
}

/** "vendor.plan" → "Vendor plan". */
const actionText = (a: string) => {
  const t = a.replace(/[._]/g, " ");
  return t.charAt(0).toUpperCase() + t.slice(1);
};

function AuditLog() {
  const { data, error, reload } = useApi<AuditEntry[]>("/admin/audit");
  return (
    <section className={cn(portalCard, "p-4 md:p-5")}>
      <CardTitle icon={History} title="Recent Admin Actions" subtitle="Every change the team makes is kept here." />
      {!data ? (
        <LoadState error={error} onRetry={reload} />
      ) : data.length === 0 ? (
        <p className="mt-3 text-[14px] text-ink/80">No actions yet.</p>
      ) : (
        <ul className="mt-3 divide-y divide-line">
          {data.map((a) => (
            <li key={a.id} className="flex flex-wrap items-baseline gap-x-3 py-2 text-[14px]">
              <span className="font-bold text-ink">{actionText(a.action)}</span>
              <span className="text-ink/80">by {a.by}</span>
              {a.reason && <span className="min-w-0 flex-1 truncate text-ink/70">&ldquo;{a.reason}&rdquo;</span>}
              <span className="ml-auto text-[12px] text-ink/70">{stampLabel(a.at)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
