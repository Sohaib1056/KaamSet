"use client";

import { useState } from "react";
import { CircleCheck, KeyRound, LogOut } from "lucide-react";
import { outlineBtn, primaryBtn } from "@/components/portal-ui";
import { settingInput } from "@/components/settings-ui";
import { api, ApiError } from "@/lib/api";
import { cn } from "@/lib/utils";

/** Change the password: the current one, then the new one twice. Other devices are signed out. */
export function PasswordForm() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ now: "", next: "", again: "" });
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  async function save() {
    if (busy) return;
    if (!form.now) return setError("Enter your current password.");
    if (form.next.length < 8) return setError("New password needs at least 8 characters.");
    if (form.next === form.now) return setError("New password must be different from the current one.");
    if (form.next !== form.again) return setError("The two new passwords do not match.");
    setError("");
    setBusy(true);
    try {
      await api("/auth/password", { method: "POST", body: { current: form.now, password: form.next } });
      setDone(true);
      setOpen(false);
      setForm({ now: "", next: "", again: "" });
    } catch (err) {
      const apiError = err instanceof ApiError ? err : null;
      setError(apiError?.fields.current ?? apiError?.fields.password ?? apiError?.message ?? "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const field = (key: keyof typeof form, label: string, auto: string) => (
    <label className="block">
      <span className="mb-1 block text-[13px] font-bold text-ink">{label}</span>
      <input
        type="password"
        autoComplete={auto}
        value={form[key]}
        onChange={(e) => {
          setForm((f) => ({ ...f, [key]: e.target.value }));
          setError("");
        }}
        className={settingInput}
      />
    </label>
  );

  return (
    <div>
      {done && !open && (
        <p role="status" className="mb-2 flex items-center gap-1.5 text-[14px] font-semibold text-primary">
          <CircleCheck className="size-4" /> Password changed. Other devices were signed out.
        </p>
      )}
      {open ? (
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            {field("now", "Current password", "current-password")}
            {field("next", "New password", "new-password")}
            {field("again", "New password again", "new-password")}
          </div>
          {error && <p role="alert" className="text-[13px] font-semibold text-red-700">{error}</p>}
          <div className="flex gap-2">
            <button type="button" onClick={() => { setOpen(false); setError(""); }} className={outlineBtn}>Cancel</button>
            <button type="button" onClick={save} disabled={busy} className={cn(primaryBtn, "disabled:opacity-70")}>{busy ? "Saving…" : "Change Password"}</button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => { setOpen(true); setDone(false); }} className={outlineBtn}>
          <KeyRound className="size-4" /> Change Password
        </button>
      )}
    </div>
  );
}

/** Signs out every other phone or computer, for a lost device. This one stays signed in. */
export function SignOutOthers() {
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState("");
  async function run() {
    setState("busy");
    setError("");
    try {
      await api("/auth/sessions/sign-out-others", { method: "POST" });
      setState("done");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not sign out other devices. Please try again.");
      setState("idle");
    }
  }
  if (state === "done") {
    return (
      <p role="status" className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-primary">
        <CircleCheck className="size-4" /> Other devices are signed out.
      </p>
    );
  }
  return (
    <span className="flex flex-col items-start gap-1">
      <button type="button" disabled={state === "busy"} onClick={() => void run()} className={cn(outlineBtn, "disabled:opacity-60")}>
        <LogOut className="size-4" /> {state === "busy" ? "Signing out…" : "Sign Out Other Devices"}
      </button>
      {error && <span role="alert" className="text-[13px] font-semibold text-red-700">{error}</span>}
    </span>
  );
}

/** Password and devices together, for each portal's settings. */
export function AccountSecurity() {
  return (
    <div className="mt-4 grid gap-4 border-t-2 border-line pt-4 md:grid-cols-[1fr_auto] md:items-start">
      <PasswordForm />
      <div className="md:text-right">
        <SignOutOthers />
        <p className="mt-1 max-w-[260px] text-[12px] text-ink/70">Lost a phone? This signs out every device except this one.</p>
      </div>
    </div>
  );
}
