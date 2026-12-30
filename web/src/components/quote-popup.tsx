"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CircleCheck, Loader2, MessageCircle, Send, X } from "lucide-react";
import { outlineBtn, primaryBtn } from "@/components/portal-ui";
import { api, ApiError } from "@/lib/api";
import type { Chat, OpenChat } from "@/lib/chat";
import { cn } from "@/lib/utils";

/** A pop-up over the page: closes on Escape or a click outside, and stops the page behind from scrolling. */
export function Popup({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = before;
      window.removeEventListener("keydown", key);
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-[640px] flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
      >
        {/* Phones: a bottom sheet with a handle */}
        <span className="mx-auto mt-2 h-1.5 w-10 shrink-0 rounded-full bg-ink/15 sm:hidden" aria-hidden />
        <div className="flex items-center gap-3 border-b border-line px-5 py-3.5 max-sm:pt-2">
          <h2 className="min-w-0 flex-1 truncate text-[17px] font-extrabold text-ink">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="grid size-9 place-items-center rounded-lg text-ink/70 hover:bg-gray-100">
            <X className="size-5" />
          </button>
        </div>
        <div className="overflow-y-auto overscroll-contain px-5 py-4 max-sm:pb-[calc(16px+env(safe-area-inset-bottom))]">{children}</div>
      </div>
    </div>
  );
}

/** Write to the other person from the pop-up; the message goes into the normal chat. */
export function QuickMessage({ open, to, chatHref }: { open: OpenChat; to: string; chatHref: string }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [problem, setProblem] = useState("");

  async function send() {
    const body = text.trim();
    if (!body || busy) return;
    setBusy(true);
    setProblem("");
    try {
      const chat = await api<Chat>("/chats", { method: "POST", body: open });
      await api(`/chats/${chat.id}/messages`, { method: "POST", body: { text: body } });
      setText("");
      setSent(true);
    } catch (e) {
      setProblem(e instanceof ApiError ? (e.fields.text ?? e.message) : "Could not send. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border-2 border-line p-3">
      <p className="mb-2 flex items-center gap-1.5 text-[14px] font-bold text-ink">
        <MessageCircle className="size-4 text-primary" /> Message {to}
      </p>
      <textarea
        value={text}
        onChange={(e) => { setText(e.target.value); setSent(false); setProblem(""); }}
        onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(); } }}
        rows={2}
        maxLength={1000}
        placeholder={`Ask ${to} a question…`}
        className="w-full resize-none rounded-lg border-2 border-line bg-white px-3 py-2 text-[14px] text-ink outline-none focus:border-primary"
      />
      {problem && <p className="mt-1 text-[13px] font-semibold text-red-700">{problem}</p>}
      {sent && (
        <p role="status" className="mt-1 flex items-center gap-1.5 text-[13px] font-semibold text-primary">
          <CircleCheck className="size-4" /> Sent. Their reply comes in Messages.
        </p>
      )}
      <div className="mt-2 flex flex-wrap justify-end gap-2">
        <Link href={chatHref} className={cn(outlineBtn, "h-9 px-3")}>Open Full Chat</Link>
        <button type="button" disabled={busy || !text.trim()} onClick={() => void send()} className={cn(primaryBtn, "h-9 px-3 disabled:opacity-60")}>
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} Send
        </button>
      </div>
    </div>
  );
}
