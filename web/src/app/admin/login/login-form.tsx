"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, CircleAlert, Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { Field, inputClass } from "@/components/ui";
import { cn } from "@/lib/utils";
import { api, ApiError, type ApiUser } from "@/lib/api";
import { isEmail, safeNext, signInAs } from "@/lib/session";

const field = cn(inputClass, "h-12 rounded-xl border-2 pl-11 text-[15px]");

/**
 * Admin sign in: email and password only. No code here:
 * a code is emailed only when an admin resets a forgotten password.
 * Only admin accounts get in; anyone else is signed straight back out.
 */
export function AdminLoginForm() {
  const router = useRouter();
  const next = useSearchParams().get("next");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<{ email?: string; password?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const errs: typeof error = {};
    if (!isEmail(email)) errs.email = "Enter your email, like name@kaamset.pk.";
    if (!password) errs.password = "Enter your password.";
    else if (password.length < 8) errs.password = "Passwords are at least 8 characters.";
    setError(errs);
    if (errs.email || errs.password) return;
    setBusy(true);
    try {
      const { user } = await api<{ user: ApiUser }>("/auth/sign-in", { method: "POST", body: { email, password } });
      if (user.role !== "admin") {
        await api("/auth/sign-out", { method: "POST" }).catch(() => {});
        throw new ApiError(403, "FORBIDDEN", "This is not an admin account. Customers and vendors sign in on the main site.");
      }
      signInAs(user);
      router.replace(safeNext(next, "/admin"));
    } catch (err) {
      setError({ form: err instanceof ApiError ? err.message : "Something went wrong. Please try again." });
      setBusy(false);
    }
  }

  return (
    <>
      <h1 className="text-[28px] font-extrabold leading-tight tracking-tight text-ink">Sign In to the Admin Panel</h1>
      <p className="mt-1.5 text-[15px] text-ink/75">Use the email and password the owner gave you.</p>

      <form onSubmit={submit} noValidate className="mt-7 space-y-4">
        <Field label="Email">
          <div className="relative">
            <Mail className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-ink/55" />
            <input
              value={email}
              onChange={(e) => { setEmail(e.target.value); setError({}); }}
              type="email"
              inputMode="email"
              autoComplete="username"
              placeholder="name@kaamset.pk"
              aria-invalid={!!error.email}
              className={cn(field, error.email && "border-red-500")}
            />
          </div>
          {error.email && <p className="mt-1.5 text-[13px] font-semibold text-red-700">{error.email}</p>}
        </Field>

        <Field label="Password">
          <div className="relative">
            <Lock className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-ink/55" />
            <input
              value={password}
              onChange={(e) => { setPassword(e.target.value); setError({}); }}
              type={show ? "text" : "password"}
              autoComplete="current-password"
              aria-invalid={!!error.password}
              className={cn(field, "pr-12", error.password && "border-red-500")}
            />
            <button
              type="button"
              onClick={() => setShow((v) => !v)}
              aria-label={show ? "Hide password" : "Show password"}
              className="absolute right-2 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-ink/60 hover:bg-mint hover:text-primary"
            >
              {show ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
            </button>
          </div>
          {error.password && <p className="mt-1.5 text-[13px] font-semibold text-red-700">{error.password}</p>}
        </Field>

        <div className="flex justify-end">
          <Link href="/admin/forgot-password" className="text-[14px] font-semibold text-primary hover:underline">
            Forgot password?
          </Link>
        </div>

        {error.form && (
          <p role="alert" className="flex items-start gap-2 rounded-xl border-2 border-red-200 bg-red-50 px-3.5 py-2.5 text-[14px] font-semibold text-red-700">
            <CircleAlert className="mt-0.5 size-4 shrink-0" /> {error.form}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary text-[15px] font-bold text-white shadow-[0_12px_24px_-12px_rgba(21,128,61,0.7)] transition hover:bg-primary-hover disabled:opacity-70"
        >
          {busy ? <Loader2 className="size-5 animate-spin" aria-label="Please Wait" /> : <>Sign in <ArrowRight className="size-5" /></>}
        </button>
      </form>
    </>
  );
}
