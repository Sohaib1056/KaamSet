"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Loader2, Mail } from "lucide-react";
import { cn } from "@/lib/utils";

const LEN = 6;
const WAIT = 30;

/** Shows the masked address like al***@gmail.com. */
export function maskEmail(email: string) {
  const [name = "", domain = ""] = email.trim().split("@");
  return `${name.slice(0, 2)}***@${domain}`;
}

/**
 * Six box entry for a code sent by email. `onDone` checks the code (it may throw an Error,
 * whose message is shown); `onResend` asks for a new one.
 */
export function CodeStep({
  email,
  button,
  onBack,
  onDone,
  onResend,
}: {
  email: string;
  button: string;
  onBack: () => void;
  onDone: (code: string) => void | Promise<void>;
  onResend?: () => void | Promise<void>;
}) {
  const [digits, setDigits] = useState<string[]>(Array(LEN).fill(""));
  const [error, setError] = useState("");
  const [wait, setWait] = useState(WAIT);
  const [resent, setResent] = useState(false);
  const [busy, setBusy] = useState(false);
  const boxes = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
    boxes.current[0]?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const code = digits.join("");

  function put(i: number, value: string) {
    const nums = value.replace(/\D/g, "");
    setError("");
    if (nums.length > 1) {
      // Pasted the whole code.
      const next = [...digits];
      nums.slice(0, LEN - i).split("").forEach((d, k) => (next[i + k] = d));
      setDigits(next);
      boxes.current[Math.min(i + nums.length, LEN - 1)]?.focus();
      return;
    }
    const next = [...digits];
    next[i] = nums;
    setDigits(next);
    if (nums && i < LEN - 1) boxes.current[i + 1]?.focus();
  }

  function key(i: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !digits[i] && i > 0) boxes.current[i - 1]?.focus();
    if (e.key === "ArrowLeft" && i > 0) boxes.current[i - 1]?.focus();
    if (e.key === "ArrowRight" && i < LEN - 1) boxes.current[i + 1]?.focus();
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (code.length < LEN) return setError("Enter all 6 digits of the code.");
    setBusy(true);
    try {
      await onDone(code);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setBusy(false);
    }
  }

  function resend() {
    void Promise.resolve(onResend?.()).catch(() => {});
    setWait(WAIT);
    setResent(true);
    setDigits(Array(LEN).fill(""));
    setError("");
    boxes.current[0]?.focus();
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="flex items-start gap-3 rounded-2xl border-2 border-primary/20 bg-mint px-4 py-3">
        <Mail className="mt-0.5 size-5 shrink-0 text-primary" />
        <p className="text-[14px] text-ink">
          We sent a 6 digit code to <span className="font-bold">{maskEmail(email)}</span>. Check your inbox and spam folder.{" "}
          <button type="button" onClick={onBack} className="font-semibold text-primary hover:underline">Wrong Email?</button>
        </p>
      </div>

      <fieldset>
        <legend className="mb-2 text-[14px] font-bold text-ink">Verification code</legend>
        <div className="flex gap-2">
          {digits.map((d, i) => (
            <input
              key={i}
              ref={(el) => {
                boxes.current[i] = el;
              }}
              value={d}
              onChange={(e) => put(i, e.target.value)}
              onKeyDown={(e) => key(i, e)}
              onFocus={(e) => e.target.select()}
              inputMode="numeric"
              autoComplete={i === 0 ? "one-time-code" : "off"}
              aria-label={`Digit ${i + 1}`}
              maxLength={LEN}
              className={cn(
                "h-12 w-full min-w-0 rounded-xl border-2 bg-white text-center text-[20px] font-bold text-ink outline-none transition focus:border-primary",
                error ? "border-red-500" : d ? "border-primary/60" : "border-line",
              )}
            />
          ))}
        </div>
        {error && <p className="mt-2 text-[13px] font-semibold text-red-700">{error}</p>}
      </fieldset>

      <p className="text-[14px] text-ink/80">
        {wait > 0 ? (
          <>{resent ? "New code sent. " : "Didn't get it? "}You can ask again in <span className="font-bold text-ink">0:{String(wait).padStart(2, "0")}</span></>
        ) : (
          <>
            Didn&apos;t get it?{" "}
            <button type="button" onClick={resend} className="font-semibold text-primary hover:underline">Send a New Code</button>
          </>
        )}
      </p>

      <button
        type="submit"
        disabled={busy}
        className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary text-[15px] font-bold text-white shadow-[0_12px_24px_-12px_rgba(21,128,61,0.7)] transition hover:bg-primary-hover disabled:opacity-70"
      >
        {busy ? <Loader2 className="size-5 animate-spin" aria-label="Please Wait" /> : <>{button} <ArrowRight className="size-5" /></>}
      </button>
      <button type="button" onClick={onBack} className="mx-auto flex items-center gap-1.5 text-[14px] font-semibold text-ink/80 hover:text-ink">
        <ArrowLeft className="size-4" /> Back
      </button>
    </form>
  );
}
