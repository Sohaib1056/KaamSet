"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, CircleAlert, CircleCheck, Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { CodeStep } from "@/components/code-step";
import { Field, inputClass } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { isEmail, signInTo } from "@/lib/session";
import { cn } from "@/lib/utils";

type Step = "email" | "code" | "password" | "done";

const primary =
  "inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary text-[15px] font-bold text-white shadow-[0_12px_24px_-12px_rgba(21,128,61,0.7)] transition hover:bg-primary-hover";
const withIcon = cn(inputClass, "h-11 rounded-xl border-2 pl-11 text-[15px]");

/** Forgot password: email → 6 digit code by email → new password. */
export function ForgotForm({ signInHref }: { signInHref?: string } = {}) {
  const params = useSearchParams();
  const next = params.get("next");
  const loginHref = signInHref ?? (next ? signInTo(next) : "/login");
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState({ a: "", b: "" });
  const [show, setShow] = useState(false);
  const [code, setCode] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const message = (err: unknown) => (err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
  const requestCode = () => api("/auth/password-reset/request", { method: "POST", body: { email } });

  async function checkCode(typed: string) {
    try {
      await api("/auth/password-reset/check", { method: "POST", body: { email, code: typed } });
    } catch (err) {
      throw new Error(message(err)); // shown under the code boxes
    }
    setCode(typed);
    setStep("password");
  }

  async function sendCode(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (!isEmail(email)) return setErrors({ email: "Enter an email like name@gmail.com" });
    setErrors({});
    setBusy(true);
    try {
      // The API emails a code only if an account uses this address, but never says which.
      await requestCode();
      setStep("code");
    } catch (err) {
      setErrors({ form: message(err) });
    }
    setBusy(false);
  }

  async function savePassword(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const err: Record<string, string> = {};
    if (pass.a.length < 8) err.a = "Use at least 8 characters";
    else if (pass.b !== pass.a) err.b = "The two passwords do not match";
    setErrors(err);
    if (Object.keys(err).length) return;
    setBusy(true);
    try {
      await api("/auth/password-reset", { method: "POST", body: { email, code, password: pass.a } });
      setStep("done");
    } catch (error) {
      const apiError = error instanceof ApiError ? error : null;
      setErrors(apiError?.fields.password ? { a: apiError.fields.password } : { form: message(error) });
    }
    setBusy(false);
  }

  const formError = errors.form && (
    <p role="alert" className="flex items-start gap-2 rounded-xl border-2 border-red-200 bg-red-50 px-3.5 py-2.5 text-[14px] font-semibold text-red-700">
      <CircleAlert className="mt-0.5 size-4 shrink-0" /> {errors.form}
    </p>
  );
  const spinner = <Loader2 className="size-5 animate-spin" aria-label="Please wait" />;

  const steps = ["Email", "Code", "Password"];
  const at = step === "email" ? 0 : step === "code" ? 1 : 2;

  if (step === "done") {
    return (
      <div className="space-y-4 rounded-2xl border-2 border-primary/20 bg-mint p-5 text-center">
        <CircleCheck className="mx-auto size-10 fill-primary text-white" />
        <div>
          <p className="text-[18px] font-extrabold text-ink">Password changed</p>
          <p className="mt-1 text-[14px] text-ink/80">Sign in with your email and the new password. Other devices were signed out.</p>
        </div>
        <Link href={loginHref} className={primary}>
          Go to sign in <ArrowRight className="size-5" />
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <ol className="flex items-center gap-2" aria-label="Steps">
        {steps.map((s, i) => (
          <li key={s} className="flex flex-1 items-center gap-2">
            <span className={cn("grid size-7 shrink-0 place-items-center rounded-full text-[13px] font-bold", i <= at ? "bg-primary text-white" : "bg-gray-100 text-ink/60")}>{i + 1}</span>
            <span className={cn("text-[13px] font-semibold", i === at ? "text-ink" : "text-ink/60")}>{s}</span>
            {i < steps.length - 1 && <span className={cn("h-0.5 flex-1 rounded", i < at ? "bg-primary" : "bg-line")} />}
          </li>
        ))}
      </ol>

      {step === "email" && (
        <form onSubmit={sendCode} noValidate className="space-y-4">
          <p className="text-[14px] text-ink/80">Enter the email you signed up with. We will send you a code to reset your password.</p>
          <Field label="Email" error={errors.email}>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-muted" aria-hidden />
              <input
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setErrors({});
                }}
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="name@gmail.com"
                className={withIcon}
              />
            </div>
          </Field>
          {formError}
          <button type="submit" disabled={busy} className={cn(primary, "disabled:opacity-70")}>
            {busy ? spinner : <>Send code <ArrowRight className="size-5" /></>}
          </button>
        </form>
      )}

      {step === "code" && <CodeStep email={email} button="Check code" onBack={() => setStep("email")} onDone={checkCode} onResend={requestCode} />}

      {step === "password" && (
        <form onSubmit={savePassword} noValidate className="space-y-4">
          <p className="text-[14px] text-ink/80">Code confirmed. Choose a new password you have not used before.</p>
          {(
            [
              ["a", "New password", "At least 8 characters."],
              ["b", "New password again", undefined],
            ] as const
          ).map(([k, label, hint]) => (
            <Field key={k} label={label} hint={hint} error={errors[k]}>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-muted" aria-hidden />
                <input
                  value={pass[k]}
                  onChange={(e) => {
                    setPass((p) => ({ ...p, [k]: e.target.value }));
                    setErrors({});
                  }}
                  type={show ? "text" : "password"}
                  autoComplete="new-password"
                  className={cn(withIcon, "pr-12")}
                />
                {k === "a" && (
                  <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-1.5 top-1/2 grid size-10 -translate-y-1/2 place-items-center text-muted hover:text-ink" aria-label={show ? "Hide password" : "Show password"}>
                    {show ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
                  </button>
                )}
              </div>
            </Field>
          ))}
          {formError}
          <button type="submit" disabled={busy} className={cn(primary, "disabled:opacity-70")}>
            {busy ? spinner : <>Save new password <ArrowRight className="size-5" /></>}
          </button>
        </form>
      )}

      <p className="border-t border-line pt-4 text-center text-sm text-muted">
        Remembered it? <Link href={loginHref} className="font-semibold text-primary hover:underline">Sign in</Link>
      </p>
    </div>
  );
}
