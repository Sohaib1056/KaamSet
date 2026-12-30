"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, HandCoins, Loader2, Lock, Send } from "lucide-react";
import { LoadState, portalCard } from "@/components/portal-ui";
import { api, ApiError } from "@/lib/api";
import { dayLabel, timeLabel } from "@/lib/bookings";
import type { Chat, ChatMessage, ChatPage, OpenChat } from "@/lib/chat";
import { refreshNotices } from "@/lib/notifications";
import { useRealtime } from "@/lib/realtime";
import { useApi } from "@/lib/use-api";
import { cn, unsplash } from "@/lib/utils";

export type ChatLink = { label: string; href: string; primary?: boolean; icon?: React.ReactNode };

const initials = (name: string) => name.split(" ").map((w) => w[0]).slice(0, 2).join("");

/** "11:00 AM" today, otherwise the day. */
const listTime = (iso: string) => (dayLabel(iso) === "Today" ? timeLabel(iso) : dayLabel(iso));

function Avatar({ name, photo, size }: { name: string; photo: string | null; size: number }) {
  return photo ? (
    <span className="relative shrink-0 overflow-hidden rounded-full bg-mint" style={{ width: size, height: size }}>
      <Image src={unsplash(photo, 120)} alt="" fill sizes={`${size}px`} unoptimized={photo.startsWith("/api/")} className="object-cover" />
    </span>
  ) : (
    <span className="grid shrink-0 place-items-center rounded-full bg-primary text-[13px] font-bold text-white" style={{ width: size, height: size }}>
      {initials(name)}
    </span>
  );
}

/**
 * Chat list and conversation, shared by the customer and vendor portals.
 * `open` starts (or finds) a chat when the page is opened from a profile or a booking.
 */
export function ChatBox({
  open,
  links,
  blockedLinks,
  hint,
  empty,
}: {
  open: OpenChat | null;
  /** Buttons above a conversation, e.g. the vendor's profile or the booking. */
  links: (chat: Chat) => ChatLink[];
  /** Buttons shown when a chat cannot be started (the professional chats only about bookings). */
  blockedLinks?: ChatLink[];
  hint: string;
  empty: React.ReactNode;
}) {
  const { data: chats, setData: setChats, error, reload } = useApi<Chat[]>("/chats");
  const [active, setActive] = useState<string | null>(null);
  const [blocked, setBlocked] = useState("");
  const opened = useRef(false);
  useRealtime("message:new", reload);

  // Opened from a profile or booking: start that chat once.
  const openKey = open ? JSON.stringify(open) : null;
  useEffect(() => {
    if (!openKey || opened.current) return;
    opened.current = true;
    api<Chat>("/chats", { method: "POST", body: JSON.parse(openKey) as OpenChat })
      .then((chat) => {
        setChats((all) => (all ? [chat, ...all.filter((c) => c.id !== chat.id)] : [chat]));
        setActive(chat.id);
      })
      .catch((e: unknown) => setBlocked(e instanceof ApiError ? e.message : "Could not open this chat. Please try again."));
  }, [openKey, setChats]);

  if (!chats) return <LoadState error={error} onRetry={reload} />;
  const chat = chats.find((c) => c.id === active);

  return (
    <div className="mx-auto max-w-[1180px]">
      {blocked && (
        <div role="alert" className="mb-3 flex flex-wrap items-center gap-3 rounded-xl border-2 border-amber-200 bg-amber-50 px-4 py-3 text-[14px] text-ink">
          <Lock className="size-5 shrink-0 text-amber-700" />
          <p className="flex-1 font-semibold">{blocked}</p>
          {blockedLinks?.map((l) => (
            <Link key={l.href} href={l.href} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3 text-[13px] font-bold text-white hover:bg-primary-hover">
              {l.icon} {l.label}
            </Link>
          ))}
        </div>
      )}
      {/* Phones: the chat list is a plain app list, and a conversation opens full screen over the tabs */}
      <div
        className={cn(
          portalCard,
          "grid h-[calc(100dvh-200px)] min-h-[440px] grid-cols-1 overflow-hidden md:grid-cols-[300px_1fr] lg:h-[calc(100dvh-110px)]",
          "max-md:h-auto max-md:min-h-0 max-md:border-0 max-md:bg-transparent max-md:shadow-none",
        )}
      >
        <ul className={cn("overflow-y-auto border-line max-md:overflow-hidden max-md:rounded-2xl max-md:border max-md:bg-white md:border-r-2", chat && "max-md:hidden")}>
          <li className="sticky top-0 z-10 border-b-2 border-line bg-white px-4 py-3 max-md:static max-md:border-b max-md:bg-mint/60 max-md:py-2.5">
            <p className="text-[17px] font-extrabold text-ink max-md:hidden">Chats</p>
            <p className="text-[12px] text-ink/70 max-md:flex max-md:items-center max-md:gap-1.5 max-md:font-semibold max-md:text-primary">{hint}</p>
          </li>
          {chats.length === 0 && <li className="px-4 py-10 text-center text-[14px] text-ink/75">No chats yet.</li>}
          {chats.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => setActive(c.id)}
                className={cn("flex w-full items-center gap-3 border-b border-line px-4 py-3 text-left hover:bg-mint max-md:py-3.5 max-md:active:bg-mint", active === c.id && "md:bg-mint")}
              >
                <Avatar name={c.person.name} photo={c.person.photo} size={48} />
                <span className="min-w-0 flex-1">
                  <span className="flex justify-between gap-2">
                    <span className="truncate font-bold text-ink">{c.person.name}</span>
                    {c.last && <span className="shrink-0 text-[12px] text-ink/70">{listTime(c.last.at)}</span>}
                  </span>
                  <span className="flex items-center gap-2">
                    <span className={cn("block min-w-0 flex-1 truncate text-[13px]", c.unread ? "font-bold text-ink" : "text-ink/75")}>
                      {c.last ? `${c.last.mine ? "You: " : ""}${c.last.text}` : "New conversation"}
                    </span>
                    {c.unread > 0 && <span className="grid min-w-[20px] place-items-center rounded-full bg-primary px-1.5 text-[11px] font-bold leading-5 text-white">{c.unread}</span>}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>

        {chat ? (
          <Thread
            key={chat.id}
            chat={chat}
            links={links(chat)}
            onBack={() => setActive(null)}
            onRead={() => setChats((all) => all?.map((c) => (c.id === chat.id ? { ...c, unread: 0 } : c)) ?? null)}
            onSent={(m) =>
              setChats((all) => {
                if (!all) return all;
                const updated = { ...chat, last: { text: m.text, mine: true, at: m.at }, updatedAt: m.at };
                return [updated, ...all.filter((c) => c.id !== chat.id)];
              })
            }
          />
        ) : (
          <div className="hidden flex-col items-center justify-center gap-2 text-center md:flex">{empty}</div>
        )}
      </div>
    </div>
  );
}

function Thread({
  chat,
  links,
  onBack,
  onRead,
  onSent,
}: {
  chat: Chat;
  links: ChatLink[];
  onBack: () => void;
  onRead: () => void;
  onSent: (m: ChatMessage) => void;
}) {
  const path = `/chats/${chat.id}/messages`;
  const { data, setData, error, reload } = useApi<ChatPage>(path);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState("");
  const [older, setOlder] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);
  const first = chat.person.name.split(" ")[0];

  useRealtime("message:new", ({ conversationId }) => {
    if (conversationId === chat.id) reload();
  });

  // Seeing the messages marks them read, here and on the bell.
  const count = data?.messages.length ?? 0;
  const unseen = data?.messages.some((m) => !m.mine && !m.read) ?? false;
  const markRead = useRef(onRead);
  useEffect(() => {
    markRead.current = onRead;
  });
  useEffect(() => {
    if (!unseen && chat.unread === 0) return;
    void api(`/chats/${chat.id}/read`, { method: "POST" })
      .then(() => {
        setData((d) => d && { ...d, messages: d.messages.map((m) => (m.mine ? m : { ...m, read: true })) });
        markRead.current();
        refreshNotices();
      })
      .catch(() => {});
  }, [unseen, chat.id, chat.unread, setData]);

  useEffect(() => {
    if (!older) bottom.current?.scrollIntoView({ block: "end" });
  }, [count, older]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    setProblem("");
    try {
      const m = await api<ChatMessage>(path, { method: "POST", body: { text: body } });
      setData((d) => d && { ...d, messages: [...d.messages.filter((x) => x.id !== m.id), m] });
      setOlder(false);
      setText("");
      onSent(m);
    } catch (err) {
      setProblem(err instanceof ApiError ? (err.fields.text ?? err.message) : "Could not send. Please try again.");
    } finally {
      setSending(false);
    }
  }

  async function loadOlder() {
    const oldest = data?.messages[0];
    if (!oldest) return;
    const page = await api<ChatPage>(`${path}?before=${encodeURIComponent(oldest.at)}`).catch(() => null);
    if (!page) return;
    setOlder(true);
    setData((d) => d && { more: page.more, messages: [...page.messages, ...d.messages] });
  }

  return (
    <div className="flex min-h-0 min-w-0 flex-col max-md:fixed max-md:inset-0 max-md:z-50 max-md:bg-white max-md:pt-[env(safe-area-inset-top)]">
      <div className="flex items-center gap-3 border-b-2 border-line p-3 max-md:gap-2 max-md:border-b max-md:px-2 max-md:py-2">
        <button type="button" onClick={onBack} className="grid size-10 place-items-center rounded-full hover:bg-mint md:hidden" aria-label="Back to chats">
          <ArrowLeft className="size-5" />
        </button>
        <Avatar name={chat.person.name} photo={chat.person.photo} size={40} />
        <span className="min-w-0">
          <span className="block truncate font-extrabold text-ink">{chat.person.name}</span>
          <span className="block truncate text-[12px] text-ink/75">{chat.booking ? `${chat.person.sub} · Booking ${chat.booking.ref}` : chat.person.sub}</span>
        </span>
        <span className="flex-1" />
        {links.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={cn(
              "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3 text-[13px] font-bold",
              l.primary ? "bg-primary text-white hover:bg-primary-hover" : "hidden border-2 border-line text-ink hover:border-primary hover:text-primary sm:inline-flex",
            )}
          >
            {l.icon} {l.label}
          </Link>
        ))}
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto overscroll-contain bg-gray-50 p-4 max-md:bg-[#eef3f0] max-md:px-3">
        <p className="mx-auto flex max-w-sm items-center justify-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-center text-[12px] font-semibold text-ink/80 ring-1 ring-line">
          <HandCoins className="size-3.5 text-primary" /> No payment in chat. Cash is paid after the work.
        </p>
        {!data ? (
          <LoadState error={error} onRetry={reload} />
        ) : (
          <>
            {data.more && (
              <button type="button" onClick={() => void loadOlder()} className="mx-auto block text-[13px] font-bold text-primary hover:underline">
                Show Older Messages
              </button>
            )}
            {data.messages.length === 0 && (
              <p className="mx-auto mt-6 max-w-xs rounded-2xl bg-white px-4 py-3 text-center text-[14px] text-ink/80 ring-1 ring-line">
                Say salam to {first} and talk about the work. Agree the price before work starts.
              </p>
            )}
            {data.messages.map((m, i) => {
              const day = dayLabel(m.at);
              const newDay = i === 0 || dayLabel(data.messages[i - 1]!.at) !== day;
              return (
                <div key={m.id}>
                  {newDay && <p className="my-2 text-center text-[12px] font-bold text-ink/60">{day}</p>}
                  <div className={cn("flex", m.mine ? "justify-end" : "justify-start")}>
                    <div className={cn("max-w-[80%] rounded-2xl px-4 py-2.5", m.mine ? "rounded-br-md bg-primary text-white" : "rounded-bl-md bg-white text-ink ring-1 ring-line")}>
                      <p className="whitespace-pre-wrap break-words">{m.text}</p>
                      <p className={cn("mt-1 text-right text-[12px]", m.mine ? "text-white/75" : "text-ink/60")}>
                        {timeLabel(m.at)}
                        {m.mine && m.read && " · Seen"}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </>
        )}
        <div ref={bottom} />
      </div>

      {problem && <p role="alert" className="border-t-2 border-red-200 bg-danger-soft px-4 py-2 text-[13px] font-semibold text-ink">{problem}</p>}
      <form onSubmit={(e) => void send(e)} className="flex gap-2 border-t-2 border-line p-3 max-md:border-t max-md:px-2 max-md:pb-[calc(8px+env(safe-area-inset-bottom))] max-md:pt-2">
        <label className="flex-1">
          <span className="sr-only">Message</span>
          <input
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setProblem("");
            }}
            maxLength={1000}
            placeholder="Type a message"
            className="h-11 w-full rounded-xl border-2 border-line px-4 text-ink outline-none focus:border-primary max-md:rounded-full max-md:border max-md:bg-gray-50 max-md:text-[16px]"
          />
        </label>
        <button type="submit" disabled={sending || !text.trim()} className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary text-white hover:bg-primary-hover disabled:opacity-60 max-md:rounded-full" aria-label="Send">
          {sending ? <Loader2 className="size-5 animate-spin" /> : <Send className="size-5" />}
        </button>
      </form>
    </div>
  );
}
