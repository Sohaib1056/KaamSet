"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, CircleCheck, ExternalLink, Flag, MessageSquareText, Phone, PhoneCall, RotateCcw, X } from "lucide-react";
import { Dropdown } from "@/components/dropdown";
import { LoadState, outlineBtn, portalCard, primaryBtn } from "@/components/portal-ui";
import { api } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import { complaintOutcomes, errorText, stampLabel, type Complaint, type ComplaintState } from "@/lib/admin-api";
import { cn } from "@/lib/utils";

const stateTone: Record<ComplaintState, string> = {
  Open: "bg-warning-soft text-amber-800",
  "In review": "bg-sky-50 text-sky-700",
  Resolved: "bg-mint text-primary",
};
const tabs: { key: "active" | "resolved"; label: string }[] = [
  { key: "active", label: "To handle" },
  { key: "resolved", label: "Resolved" },
];

export function ComplaintDesk() {
  const { data, error, reload } = useApi<Complaint[]>("/admin/complaints");
  if (!data) return <LoadState error={error} onRetry={reload} />;
  return <Desk seed={data} />;
}

/** The change a button makes: the API route after /admin/complaints/:number, its body, and what to say after. */
type Change = { path: "review" | "notes" | "resolve" | "reopen"; body?: object; message: string };

function Desk({ seed }: { seed: Complaint[] }) {
  const openParam = useSearchParams().get("open");
  const [items, setItems] = useState<Complaint[]>(seed);
  const first = seed.find((c) => c.id === openParam || String(c.number) === openParam) ?? seed[0];
  const [tab, setTab] = useState<"active" | "resolved">(first?.state === "Resolved" ? "resolved" : "active");
  const [selected, setSelected] = useState<string | undefined>(first?.id);
  const [notice, setNotice] = useState("");

  const inTab = (c: Complaint) => (tab === "resolved" ? c.state === "Resolved" : c.state !== "Resolved");
  const list = items.filter(inTab);
  const current = items.find((c) => c.id === selected && inTab(c)) ?? list[0];

  /** Saves a change; the page then shows the complaint as the API returns it. */
  const update = async (c: Complaint, { path, body, message }: Change) => {
    const next = await api<Complaint>(`/admin/complaints/${c.number}/${path}`, { method: "POST", body });
    setItems((all) => all.map((x) => (x.id === c.id ? next : x)));
    setNotice(message);
  };

  return (
    <div className="space-y-4">
      {notice && (
        <p role="status" className="flex items-center gap-2 rounded-xl border-2 border-primary/30 bg-mint px-4 py-3 text-[14px] font-semibold text-ink">
          <CircleCheck className="size-5 shrink-0 text-primary" /> {notice}
          <button type="button" onClick={() => setNotice("")} aria-label="Close" className="ml-auto grid size-7 place-items-center rounded-md hover:bg-white"><X className="size-4" /></button>
        </p>
      )}

      <div className="grid gap-4 xl:grid-cols-[340px_1fr]">
        <section className={cn(portalCard, "self-start")}>
          <div role="tablist" aria-label="Complaints" className="flex gap-1 border-b-2 border-line p-2">
            {tabs.map((t) => {
              const n = items.filter((c) => (t.key === "resolved" ? c.state === "Resolved" : c.state !== "Resolved")).length;
              return (
                <button
                  key={t.key}
                  role="tab"
                  type="button"
                  aria-selected={tab === t.key}
                  onClick={() => setTab(t.key)}
                  className={cn("inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg text-[14px] font-bold", tab === t.key ? "bg-primary text-white" : "text-ink/80 hover:bg-mint")}
                >
                  {t.label} <span className={cn("rounded-full px-1.5 text-[12px]", tab === t.key ? "bg-white/20" : "bg-gray-100")}>{n}</span>
                </button>
              );
            })}
          </div>
          {list.length ? (
            <ul className="divide-y-2 divide-line">
              {list.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelected(c.id);
                      requestAnimationFrame(() => { if (window.innerWidth < 1280) document.getElementById("complaint-detail")?.scrollIntoView({ behavior: "smooth", block: "start" }); });
                    }}
                    className={cn("flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-mint/50", current?.id === c.id && "bg-mint")}
                  >
                    <span className={cn("mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg", c.urgent ? "bg-red-50 text-red-700" : "bg-gray-100 text-ink/70")}>
                      {c.urgent ? <AlertTriangle className="size-4" /> : <Flag className="size-4" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-bold text-ink">{c.reason}</span>
                      <span className="block truncate text-[13px] text-ink/80">{c.from}: {c.name}</span>
                      <span className="mt-1 flex items-center gap-2 text-[12px] text-ink/70">
                        <span className={cn("rounded-full px-2 py-0.5 font-bold", stateTone[c.state])}>{c.state}</span> {stampLabel(c.date)}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="p-8 text-center text-[14px] text-ink/80">{tab === "resolved" ? "Nothing resolved yet." : "No complaints to handle. 🎉"}</p>
          )}
        </section>

        {current ? <Detail key={current.id} c={current} update={update} /> : <div className={cn(portalCard, "grid place-items-center p-10 text-ink/80")}>Choose a complaint</div>}
      </div>
    </div>
  );
}

function Detail({ c, update }: { c: Complaint; update: (c: Complaint, change: Change) => Promise<void> }) {
  const [text, setText] = useState("");
  const [outcome, setOutcome] = useState("");
  const [resolving, setResolving] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function run(change: Change) {
    setBusy(true);
    setError("");
    try {
      await update(c, change);
      return true;
    } catch (e) {
      setError(errorText(e));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function addNote() {
    if (text.trim().length < 5) return setError("Write a short note first.");
    if (await run({ path: "notes", body: { text: text.trim() }, message: "Note added." })) setText("");
  }

  function resolve() {
    if (!outcome) return setError("Choose what you decided.");
    if (text.trim().length < 10) return setError("Explain the decision in a note (at least 10 letters).");
    return run({ path: "resolve", body: { outcome, note: text.trim() }, message: `${c.id} decided. Both sides got a notice.` });
  }

  return (
    <section id="complaint-detail" className={cn(portalCard, "scroll-mt-20 p-4 md:p-5")}>
      <div className="flex flex-wrap items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-bold uppercase tracking-wide text-ink/70">Complaint {c.id} · {stampLabel(c.date)}</p>
          <h3 className="text-[22px] font-extrabold leading-tight tracking-tight text-ink">{c.reason}</h3>
        </div>
        {c.urgent && <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-1 text-[12px] font-bold text-red-700"><AlertTriangle className="size-3.5" /> Urgent</span>}
        <span className={cn("rounded-full px-2.5 py-1 text-[12px] font-bold", stateTone[c.state])}>{c.state}</span>
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <div className="rounded-xl border-2 border-line p-3">
          <p className="text-[12px] font-bold uppercase tracking-wide text-ink/70">Reported by ({c.from.toLowerCase()})</p>
          <p className="text-[15px] font-bold text-ink">{c.name}</p>
          {c.phone && (
            <a href={`tel:${c.phone.replace(/\s/g, "")}`} className="inline-flex items-center gap-1 text-[14px] font-semibold text-primary hover:underline">
              <Phone className="size-3.5" /> {c.phone}
            </a>
          )}
        </div>
        <div className="rounded-xl border-2 border-line p-3">
          <p className="text-[12px] font-bold uppercase tracking-wide text-ink/70">About</p>
          <p className="text-[15px] font-bold text-ink">{c.against}</p>
          {c.againstPhone && (
            <a href={`tel:${c.againstPhone.replace(/\s/g, "")}`} className="mr-3 inline-flex items-center gap-1 text-[14px] font-semibold text-primary hover:underline">
              <Phone className="size-3.5" /> {c.againstPhone}
            </a>
          )}
          {c.againstId && (c.againstRole === "vendor" || c.againstRole === "customer") && (
            <Link
              href={c.againstRole === "vendor" ? `/admin/vendors/${c.againstId}` : `/admin/customers/${c.againstId}`}
              className="inline-flex items-center gap-1 text-[14px] font-semibold text-primary hover:underline"
            >
              Open {c.againstRole} <ExternalLink className="size-3.5" />
            </Link>
          )}
        </div>
      </div>

      <div className="mt-3 rounded-xl bg-gray-50 p-3">
        <p className="text-[12px] font-bold uppercase tracking-wide text-ink/70">
          {c.booking ? (
            <Link href={`/admin/bookings?open=${c.booking}`} className="text-primary hover:underline">
              Booking {c.bookingId}
            </Link>
          ) : (
            "No booking"
          )}{" "}
          · {c.service}
        </p>
        <p className="mt-1 text-[15px] leading-7 text-ink">&ldquo;{c.text}&rdquo;</p>
      </div>

      {c.outcome && (
        <p className="mt-3 flex items-center gap-2 rounded-xl border-2 border-primary/30 bg-mint p-3 text-[14px] font-bold text-ink">
          <CircleCheck className="size-5 text-primary" /> Decision: {c.outcome}
        </p>
      )}

      <div className="mt-4">
        <p className="flex items-center gap-2 text-[15px] font-extrabold text-ink"><MessageSquareText className="size-4 text-primary" /> Notes</p>
        {c.notes.length ? (
          <ol className="mt-2 space-y-2">
            {c.notes.map((n, i) => (
              <li key={i} className="rounded-lg border-2 border-line p-2.5">
                <p className="text-[14px] text-ink">{n.text}</p>
                <p className="text-[12px] text-ink/70">{n.by} · {stampLabel(n.time)}</p>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-1 text-[14px] text-ink/75">No notes yet. Write what each side told you.</p>
        )}
      </div>

      {c.state === "Resolved" ? (
        <>
          <button type="button" disabled={busy} onClick={() => run({ path: "reopen", message: `${c.id} opened again.` })} className={cn(outlineBtn, "mt-4")}>
            <RotateCcw className="size-4" /> Open Again
          </button>
          {error && <p className="mt-2 text-[13px] font-semibold text-red-700">{error}</p>}
        </>
      ) : (
        <div className="mt-4 space-y-3 border-t-2 border-line pt-4">
          <textarea
            rows={3}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setError("");
            }}
            placeholder="Called the vendor. He says the customer asked for extra work."
            aria-label="Note"
            className="w-full rounded-lg border-2 border-line px-3 py-2 text-[14px] text-ink outline-none focus:border-primary"
          />
          {resolving && (
            <div className="max-w-sm">
              <span className="mb-1 block text-[13px] font-bold text-ink">What did you decide?</span>
              <Dropdown value={outcome} onChange={(v) => { setOutcome(v); setError(""); }} placeholder="Choose a decision" options={[...complaintOutcomes]} aria-label="Decision" />
            </div>
          )}
          {error && <p className="text-[13px] font-semibold text-red-700">{error}</p>}
          <div className="flex flex-wrap gap-2">
            {c.state === "Open" && (
              <button
                type="button"
                disabled={busy}
                onClick={() => run({ path: "review", message: `${c.id} is now in review.` })}
                className={outlineBtn}
              >
                <PhoneCall className="size-4" /> Start Review
              </button>
            )}
            <button type="button" disabled={busy} onClick={addNote} className={outlineBtn}>Add Note</button>
            {resolving ? (
              <>
                <button type="button" onClick={() => setResolving(false)} className={outlineBtn}>Back</button>
                <button type="button" disabled={busy} onClick={resolve} className={primaryBtn}><CircleCheck className="size-4" /> Save Decision</button>
              </>
            ) : (
              <button type="button" onClick={() => setResolving(true)} className={primaryBtn}><CircleCheck className="size-4" /> Resolve</button>
            )}
          </div>
          <p className="text-[12px] text-ink/70">KaamSet does not handle money. If there is a money problem, help both sides agree, and warn or suspend a professional who breaks the rules.</p>
        </div>
      )}
    </section>
  );
}
