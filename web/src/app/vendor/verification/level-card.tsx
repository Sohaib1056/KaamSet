"use client";

import { useState } from "react";
import { AlertTriangle, BadgeCheck, Check, Clock, ExternalLink, FileUp, Loader2, Lock, Paperclip, X } from "lucide-react";
import { portalCard, primaryBtn } from "@/components/portal-ui";
import { ApiError } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { LevelState, VerificationOverview } from "@/lib/vendor-api";
import { documentHints, type verificationLevels } from "@/lib/vendor-portal";

type Copy = (typeof verificationLevels)[number];
type Level = VerificationOverview["levels"][number];
/** What is sent: each chosen file under its document's label, and the typed note. */
export type Sending = { files: [label: string, file: File][]; note: string };

const MAX_SIZE = 8 * 1024 * 1024;

const tone: Record<LevelState, string> = {
  approved: "bg-mint text-primary",
  submitted: "bg-sky-50 text-sky-700",
  rejected: "bg-warning-soft text-amber-800",
  not_started: "bg-gray-100 text-ink/80",
};
const label: Record<LevelState, string> = {
  approved: "Approved",
  submitted: "Being checked",
  rejected: "Send again",
  not_started: "Not started",
};

export function LevelCard({ copy, level, locked, onSend }: { copy: Copy; level: Level; locked: boolean; onSend: (s: Sending) => Promise<void> }) {
  const [chosen, setChosen] = useState<Record<string, File>>({});
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const complete = level.state === "approved";
  const isLocked = locked && !complete;
  const canSend = !complete && !isLocked && level.state !== "submitted";
  const hasUploads = level.docs.length > 0 || !!level.noteField;
  const ready = level.docs.every((d) => !d.required || chosen[d.label]) && (!level.noteField?.required || note.trim().length >= 10);

  function choose(doc: string, file: File | undefined) {
    if (!file) return;
    if (file.size > MAX_SIZE) return setError(`${file.name} is too big. Each file must be under 8 MB.`);
    setError(null);
    setChosen((c) => ({ ...c, [doc]: file }));
  }

  async function send() {
    setSending(true);
    setError(null);
    try {
      await onSend({ files: level.docs.filter((d) => chosen[d.label]).map((d) => [d.label, chosen[d.label]!]), note: note.trim() });
      setChosen({});
      setNote("");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not send. Please try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <section className={cn(portalCard, "flex flex-col p-4 md:p-5", isLocked && "bg-gray-50/70")}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl text-[15px] font-extrabold", complete ? "bg-brand text-forest" : "bg-mint text-primary")}>
            {complete ? <BadgeCheck className="size-5" /> : copy.level}
          </span>
          <div>
            <p className="text-[12px] font-bold uppercase tracking-wide text-ink/70">Level {copy.level}</p>
            <h3 className="text-[18px] font-extrabold leading-tight tracking-tight text-ink">{copy.title}</h3>
          </div>
        </div>
        <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[12px] font-bold", isLocked ? "bg-gray-100 text-ink/80" : tone[level.state])}>
          {isLocked ? <Lock className="size-3" /> : level.state === "submitted" ? <Clock className="size-3" /> : complete ? <Check className="size-3" /> : null}
          {isLocked ? "Locked" : label[level.state]}
        </span>
      </div>
      <p className="mt-3 text-[14px] text-ink/85">{copy.text}</p>

      {level.state === "rejected" && level.note && !isLocked && (
        <p className="mt-3 flex items-start gap-2 rounded-lg border-2 border-amber-200 bg-warning-soft px-3 py-2 text-[13px] font-medium text-ink">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-700" />
          <span>
            <b>Our team:</b> {level.note}
          </span>
        </p>
      )}

      {/* What to send: one place per document, or the list for the phone check. */}
      {canSend && hasUploads ? (
        <ul className="mt-3 space-y-2">
          {level.docs.map((d) => {
            const file = chosen[d.label];
            return (
              <li key={d.label} className={cn("rounded-lg border-2 p-3", file ? "border-primary/40 bg-mint/50" : "border-line")}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[14px] font-bold text-ink">
                      {d.label} {!d.required && <span className="text-[12px] font-semibold text-ink/60">(optional)</span>}
                    </p>
                    {documentHints[d.label] && <p className="text-[12px] text-ink/70">{documentHints[d.label]}</p>}
                  </div>
                  {file ? (
                    <span className="flex min-w-0 items-center gap-1.5 text-[13px] font-semibold text-ink">
                      <Paperclip className="size-3.5 shrink-0 text-primary" /> <span className="max-w-[140px] truncate">{file.name}</span>
                      <button type="button" aria-label={`Remove ${d.label}`} onClick={() => setChosen((c) => Object.fromEntries(Object.entries(c).filter(([k]) => k !== d.label)))} className="grid size-6 place-items-center rounded-full hover:bg-white">
                        <X className="size-3.5" />
                      </button>
                    </span>
                  ) : (
                    <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-white px-3 text-[13px] font-bold text-primary ring-2 ring-inset ring-primary hover:bg-mint">
                      <FileUp className="size-4" /> Choose
                      <input type="file" accept="image/png,image/jpeg,application/pdf" className="sr-only" aria-label={`Choose ${d.label}`} onChange={(e) => { choose(d.label, e.target.files?.[0]); e.target.value = ""; }} />
                    </label>
                  )}
                </div>
              </li>
            );
          })}
          {level.noteField && (
            <li className="rounded-lg border-2 border-line p-3">
              <label className="block">
                <span className="text-[14px] font-bold text-ink">{level.noteField.label}</span>
                {documentHints[level.noteField.label] && <span className="block text-[12px] text-ink/70">{documentHints[level.noteField.label]}</span>}
                <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={500} placeholder={"Ahmed Khan, 0300 1234567\nSara Ali, 0321 7654321"} className="mt-2 w-full rounded-lg border-2 border-line px-3 py-2 text-[14px] text-ink outline-none focus:border-primary" />
              </label>
            </li>
          )}
        </ul>
      ) : !hasUploads ? (
        <>
          <p className="mt-3 text-[13px] font-bold text-ink">What we need</p>
          <ul className="mt-1.5 space-y-1.5">
            {copy.docs.map((d) => (
              <li key={d} className="flex items-start gap-2 text-[14px] text-ink/85">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" /> {d}
              </li>
            ))}
          </ul>
        </>
      ) : null}

      {/* What was sent last time: the vendor's own documents, private. */}
      {(level.files.length > 0 || level.myNote) && level.state !== "not_started" && (
        <div className="mt-3">
          <p className="text-[13px] font-bold text-ink">{level.state === "rejected" ? "What you sent last time" : "What you sent"}</p>
          <ul className="mt-1.5 space-y-1">
            {level.files.map((f) => (
              <li key={f.id} className="flex items-center gap-2 rounded-lg bg-mint px-3 py-1.5 text-[13px] font-semibold text-ink">
                <Paperclip className="size-3.5 shrink-0 text-primary" /> <span className="flex-1 truncate">{f.label}</span>
                <a href={`/api/v1/vendor/verification/files/${f.id}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-bold text-primary hover:underline">
                  View <ExternalLink className="size-3.5" />
                </a>
              </li>
            ))}
            {level.myNote && <li className="whitespace-pre-line rounded-lg bg-mint px-3 py-1.5 text-[13px] text-ink">{level.myNote}</li>}
          </ul>
        </div>
      )}

      {error && <p className="mt-3 text-[14px] font-medium text-danger">{error}</p>}
      <div className="mt-auto pt-4">
        {complete ? (
          <p className="flex items-center gap-2 text-[14px] font-bold text-primary">
            <BadgeCheck className="size-5" /> Checked
          </p>
        ) : isLocked ? (
          <p className="flex items-center gap-2 text-[14px] font-semibold text-ink/80">
            <Lock className="size-4" /> Available on the Verified plan
          </p>
        ) : level.state === "submitted" ? (
          <p className="text-[14px] font-semibold text-sky-700">{hasUploads ? "Our team is checking what you sent." : "Our team will call you to confirm."}</p>
        ) : (
          <button type="button" disabled={sending || (hasUploads && !ready)} onClick={() => void send()} className={cn(primaryBtn, "disabled:opacity-50")}>
            {sending && <Loader2 className="size-4 animate-spin" />} {hasUploads ? "Send for Checking" : "Ask Us to Check"}
          </button>
        )}
        {canSend && level.docs.length > 0 && <p className="mt-2 text-[12px] text-ink/70">Photos (JPG, PNG) or PDF, 8 MB each at most. Only our verification team sees them.</p>}
      </div>
    </section>
  );
}
