"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, CircleAlert, CircleCheck, Eye, EyeOff, Loader2, Lock, Mail, Phone, Store, User } from "lucide-react";
import { Field, inputClass } from "./ui";
import { cn, showFirstError } from "@/lib/utils";
import { api, ApiError, type ApiUser } from "@/lib/api";
import { isEmail, portalHome, safeNext, signInAs, signInTo, signUpTo } from "@/lib/session";

type Mode = "login" | "register";
type Role = "customer" | "vendor";

const roles = [
  { id: "customer", label: "I need a service", hint: "Find and book professionals", icon: User },
  { id: "vendor", label: "I offer services", hint: "Get customers for your skills", icon: Store },
] as const;

export function AuthForm({ mode, initialRole = "customer" }: { mode: Mode; initialRole?: Role }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [role, setRoleState] = useState<Role>(
    params.get("role") === "vendor" || params.get("next")?.startsWith("/vendor") ? "vendor" : initialRole,
  );
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const nextPath = params.get("next");

  // Keep the role in the address so the photo beside the form can follow it.
  const setRole = (r: Role) => {
    setRoleState(r);
    const q = new URLSearchParams(params.toString());
    if (r === "vendor") q.set("role", "vendor");
    else q.delete("role");
    const s = q.toString();
    router.replace(s ? `${pathname}?${s}` : pathname, { scroll: false });
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setFormError("");
    const next: Record<string, string> = {};
    if (mode === "register" && name.trim().length < 2) next.name = "Enter your full name";
    if (!isEmail(email)) next.email = "Enter an email like name@gmail.com";
    if (mode === "register" && !/^03\d{9}$/.test(phone.replace(/[\s-]/g, ""))) next.phone = "Enter a mobile number like 0300 1234567";
    if (password.length < 8) next.password = "Use at least 8 characters";
    setErrors(next);
    if (Object.keys(next).length) return showFirstError();
    setBusy(true);
    try {
      const { user } =
        mode === "register"
          ? await api<{ user: ApiUser }>("/auth/register", { method: "POST", body: { role, name, email, phone, password } })
          : await api<{ user: ApiUser }>("/auth/sign-in", { method: "POST", body: { email, password } });
      signInAs(user);
      // Each account goes to its own portal; customers come back to where they were.
      router.push(user.role === "customer" ? safeNext(nextPath, "/dashboard") : portalHome(user.role));
    } catch (err) {
      const apiError = err instanceof ApiError ? err : null;
      if (apiError && Object.keys(apiError.fields).length) setErrors(apiError.fields);
      else setFormError(apiError?.message ?? "Something went wrong. Please try again.");
      setBusy(false);
    }
  }

  const clear = (k: string) => {
    setErrors((x) => ({ ...x, [k]: "" }));
    setFormError("");
  };
  const withIcon = cn(inputClass, "h-11 rounded-xl border-2 pl-11 text-[15px]");

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      {nextPath && (
        <p className="rounded-2xl border border-primary/20 bg-mint px-4 py-3 text-sm font-medium text-ink">
          {mode === "register" ? "Create a free account to continue." : "Sign in to continue."} You will come straight back to where you were.
        </p>
      )}

      <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Account type">
        {roles.map(({ id, label, hint, icon: Icon }) => {
          const on = role === id;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setRole(id)}
              className={cn(
                "relative flex flex-col items-start gap-1.5 rounded-2xl border-2 p-3 text-left transition",
                on ? "border-primary bg-mint shadow-[0_10px_24px_-14px_rgba(21,128,61,0.6)]" : "border-line bg-white hover:border-primary/40",
              )}
            >
              <span className={cn("grid size-8 place-items-center rounded-lg transition", on ? "bg-primary text-white" : "bg-gray-100 text-ink/70")}>
                <Icon className="size-4" />
              </span>
              <span>
                <span className={cn("block text-[14px] font-bold", on ? "text-primary" : "text-ink")}>{label}</span>
                <span className="block text-xs text-muted">{hint}</span>
              </span>
              {on && <CircleCheck className="absolute right-3 top-3 size-5 fill-primary text-white" aria-hidden />}
            </button>
          );
        })}
      </div>

      {mode === "register" && (
        <Field label={role === "vendor" ? "Full name or business name" : "Full name"} error={errors.name}>
          <div className="relative">
            <User className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-muted" aria-hidden />
            <input
              value={name}
              onChange={(e) => { setName(e.target.value); clear("name"); }}
              autoComplete="name"
              placeholder={role === "vendor" ? "Imran Aslam or Aslam Plumbing" : "Your full name"}
              className={withIcon}
            />
          </div>
        </Field>
      )}

      <Field label="Email" error={errors.email}>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-muted" aria-hidden />
          <input
            value={email}
            onChange={(e) => { setEmail(e.target.value); clear("email"); }}
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="name@gmail.com"
            className={withIcon}
          />
        </div>
      </Field>

      {mode === "register" && (
        <Field label="Mobile number" hint={role === "vendor" ? "Customers and our team use it to reach you about work." : "The professional uses it to reach you about your booking."} error={errors.phone}>
          <div className="relative">
            <Phone className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-muted" aria-hidden />
            <input
              value={phone}
              onChange={(e) => { setPhone(e.target.value); clear("phone"); }}
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="0300 1234567"
              className={withIcon}
            />
          </div>
        </Field>
      )}

      <Field label="Password" hint={mode === "register" ? "At least 8 characters." : undefined} error={errors.password}>
        <div className="relative">
          <Lock className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-muted" aria-hidden />
          <input
            value={password}
            onChange={(e) => { setPassword(e.target.value); clear("password"); }}
            type={show ? "text" : "password"}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            placeholder={mode === "login" ? "Your password" : "Create a password"}
            className={cn(withIcon, "pr-12")}
          />
          <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-1.5 top-1/2 grid size-10 -translate-y-1/2 place-items-center text-muted hover:text-ink" aria-label={show ? "Hide password" : "Show password"}>
            {show ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
          </button>
        </div>
      </Field>

      {mode === "login" && (
        <div className="-mt-2 text-right">
          <Link href={nextPath ? `/forgot-password?next=${encodeURIComponent(nextPath)}` : "/forgot-password"} className="text-sm font-semibold text-primary hover:underline">Forgot password?</Link>
        </div>
      )}

      {formError && (
        <p role="alert" className="flex items-start gap-2 rounded-xl border-2 border-red-200 bg-red-50 px-3.5 py-2.5 text-[14px] font-semibold text-red-700">
          <CircleAlert className="mt-0.5 size-4 shrink-0" /> {formError}
        </p>
      )}

      <button
        type="submit"
        disabled={busy}
        className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary text-[15px] font-bold text-white shadow-[0_12px_24px_-12px_rgba(21,128,61,0.7)] transition hover:bg-primary-hover disabled:opacity-70"
      >
        {busy ? <Loader2 className="size-5 animate-spin" aria-label="Please Wait" /> : <>{mode === "login" ? "Sign In" : role === "vendor" ? "Create Vendor Account" : "Create Account"} <ArrowRight className="size-5" /></>}
      </button>

      {mode === "register" && (
        <p className="text-center text-xs leading-5 text-muted">
          By creating an account you agree to our <Link href="/terms" className="font-semibold text-ink hover:underline">Terms</Link> and{" "}
          <Link href="/privacy" className="font-semibold text-ink hover:underline">Privacy Policy</Link>.
        </p>
      )}

      <p className="border-t border-line pt-4 text-center text-sm text-muted">
        {mode === "login" ? (
          <>New to KaamSet? <Link href={nextPath ? signUpTo(nextPath) : "/register"} className="font-semibold text-primary hover:underline">Create an account</Link></>
        ) : (
          <>Already have an account? <Link href={nextPath ? signInTo(nextPath) : "/login"} className="font-semibold text-primary hover:underline">Sign in</Link></>
        )}
      </p>
    </form>
  );
}
