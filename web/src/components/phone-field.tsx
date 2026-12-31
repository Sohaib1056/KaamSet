"use client";

import { useState } from "react";
import { CircleCheck, Pencil, Phone } from "lucide-react";
import { outlineBtn, primaryBtn } from "@/components/portal-ui";
import { settingInput } from "@/components/settings-ui";
import { api, ApiError } from "@/lib/api";
import { signIn, useSession } from "@/lib/session";
import { cn, showFirstError } from "@/lib/utils";

/**
 * The account's mobile number, with a Change button: the new number and the current password.
 * Used on the customer profile, the vendor profile and vendor settings.
 */
export function PhoneField({ phone: initial, hint }: { phone: string | null; hint?: string }) {
  const { session } = useSession();
  const [phone, setPhone] = useState(initial);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ phone: "", current: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function save() {
    const next: Record<string, string> = {};
    if (!/^03\d{9}$/.test(form.phone.replace(/[\s-]/g, ""))) next.phone = "Enter a mobile number like 0300 1234567.";
    if (!form.current) next.current = "Enter your current password.";
    setErrors(next);
    if (Object.keys(next).length) return showFirstError();
    setBusy(true);
    try {
      const res = await api<{ phone: string; recheck: boolean }>("/auth/phone", { method: "POST", body: form });
      setPhone(res.phone);
      if (session) signIn({ ...session, phone: res.phone });
      setNotice(res.recheck ? "Number changed. Your mobile check badge was removed: send verification level 1 again." : "Number changed.");
      setOpen(false);
      setForm({ phone: "", current: "" });
    } catch (err) {
      const apiError = err instanceof ApiError ? err : null;
      setErrors(apiError && Object.keys(apiError.fields).length ? apiError.fields : { form: apiError?.message ?? "Could not save. Check your internet and try again." });
    } finally {
      setBusy(false);
    }
  }

  const input = (key: "phone" | "current", label: string, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <label className="block">
      <span className="mb-1 block text-[13px] font-bold text-ink">{label}</span>
      <input
        {...props}
        value={form[key]}
        onChange={(e) => {
          setForm((f) => ({ ...f, [key]: e.target.value }));
          setErrors({});
        }}
        className={cn(settingInput, errors[key] && "border-danger")}
      />
      {errors[key] && <span className="mt-1 block text-[12px] font-semibold text-danger">{errors[key]}</span>}
    </label>
  );

  return (
    <div className="min-w-0">
      <span className="mb-1 block text-[14px] font-bold text-ink">Mobile number</span>
      <div className="flex h-10 items-center gap-2 rounded-lg border-2 border-line bg-gray-50 px-3 text-[14px] text-ink">
        <Phone className="size-4 shrink-0 text-ink/60" /> <span className="truncate">{phone || "Not added"}</span>
        {!open && (
          <button type="button" onClick={() => { setOpen(true); setNotice(""); }} className="ml-auto inline-flex items-center gap-1 text-[13px] font-bold text-primary hover:underline">
            <Pencil className="size-3.5" /> Change
          </button>
        )}
      </div>
      {notice && (
        <p role="status" className="mt-1 flex items-center gap-1 text-[12px] font-semibold text-primary">
          <CircleCheck className="size-3.5 shrink-0" /> {notice}
        </p>
      )}
      {!open && !notice && hint && <span className="mt-1 block text-[12px] text-ink/70">{hint}</span>}
      {open && (
        <div className="mt-2 space-y-3 rounded-lg border-2 border-line p-3">
          {input("phone", "New mobile number", { type: "tel", inputMode: "tel", placeholder: "0300 1234567", autoComplete: "tel" })}
          {input("current", "Current password", { type: "password", autoComplete: "current-password" })}
          {errors.form && <p role="alert" className="text-[12px] font-semibold text-danger">{errors.form}</p>}
          <div className="flex gap-2">
            <button type="button" onClick={save} disabled={busy} className={cn(primaryBtn, "h-9")}>{busy ? "Saving…" : "Save number"}</button>
            <button type="button" onClick={() => { setOpen(false); setErrors({}); }} className={cn(outlineBtn, "h-9")}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}
