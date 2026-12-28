"use client";

import { useState } from "react";
import { CircleAlert, ShieldAlert } from "lucide-react";
import { outlineBtn } from "@/components/portal-ui";
import { api, ApiError } from "@/lib/api";
import { problemStateLabel, whenLabel, type Problem } from "@/lib/bookings";
import { cn } from "@/lib/utils";

const field = "w-full rounded-lg border-2 border-line bg-white px-3 py-2 text-[14px] text-ink outline-none focus:border-primary";

/**
 * "Report a Problem" on a booking, for customers and vendors.
 * Shows the report already sent, or a short form that goes to the KaamSet team.
 */
export function ProblemReport({ booking, problem, reasons, onSent }: { booking: number; problem: Problem | null; reasons: string[]; onSent: () => void }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (problem && problem.state !== "resolved") {
    return (
      <div className="rounded-xl border-2 border-amber-200 bg-amber-50 p-3 text-[13px] text-ink">
        <p className="flex items-center gap-1.5 font-bold"><ShieldAlert className="size-4 text-amber-700" /> Problem {problem.ref}: {problemStateLabel[problem.state]}</p>
        <p className="mt-0.5 text-ink/80">{problem.reason} · sent {whenLabel(problem.createdAt)}. We will tell you what we decide.</p>
      </div>
    );
  }

  async function send() {
    if (!reason) return setError("Choose what went wrong.");
    if (text.trim().length < 10) return setError("Tell us what happened in a few words.");
    setBusy(true);
    setError("");
    try {
      await api("/complaints", { method: "POST", body: { booking, reason, text: text.trim() } });
      setOpen(false);
      onSent();
    } catch (e) {
      setError(e instanceof ApiError ? (e.fields.text ?? e.fields.reason ?? e.message) : "Could not send. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      {problem && (
        <p className="rounded-xl bg-gray-50 p-3 text-[13px] text-ink/80">
          <span className="font-bold text-ink">Problem {problem.ref} decided:</span> {problem.outcome ?? "Closed by our team."}
        </p>
      )}
      {!open ? (
        <button type="button" onClick={() => setOpen(true)} className={cn(outlineBtn, "w-full hover:border-danger hover:text-danger")}>
          <CircleAlert className="size-4" /> Report a Problem
        </button>
      ) : (
        <div className="space-y-3 rounded-xl border-2 border-line bg-gray-50 p-3">
          <p className="text-[14px] font-bold text-ink">What went wrong?</p>
          <div className="space-y-1.5">
            {reasons.map((r) => (
              <label key={r} className="flex cursor-pointer items-center gap-2 text-[14px] text-ink">
                <input type="radio" name="problem" checked={reason === r} onChange={() => { setReason(r); setError(""); }} className="size-4 accent-[#15803d]" /> {r}
              </label>
            ))}
          </div>
          <label className="block">
            <span className="sr-only">What happened</span>
            <textarea rows={3} maxLength={1000} value={text} onChange={(e) => { setText(e.target.value); setError(""); }} placeholder="Tell us what happened" className={field} />
          </label>
          <p className="text-[12px] text-ink/70">Only our team sees this. We may contact both sides before deciding.</p>
          {error && <p role="alert" className="text-[13px] font-semibold text-danger">{error}</p>}
          <div className="flex gap-2">
            <button type="button" onClick={() => setOpen(false)} className={cn(outlineBtn, "flex-1")}>Back</button>
            <button type="button" disabled={busy} onClick={() => void send()} className="inline-flex h-10 flex-1 items-center justify-center rounded-lg bg-danger px-3 text-[14px] font-bold text-white hover:opacity-90 disabled:opacity-60">Send to KaamSet</button>
          </div>
        </div>
      )}
    </div>
  );
}
