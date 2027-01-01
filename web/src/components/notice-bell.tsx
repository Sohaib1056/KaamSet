"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Bell, BellOff, CalendarCheck, CheckCheck, Crown, MessageCircle, ShieldCheck, Star, Users } from "lucide-react";
import { whenLabel } from "@/lib/bookings";
import type { NoticeKind, Notices } from "@/lib/notifications";
import { cn } from "@/lib/utils";

const icons: Record<NoticeKind, typeof Bell> = {
  booking: CalendarCheck,
  message: MessageCircle,
  offer: Users,
  review: Star,
  plan: Crown,
  check: ShieldCheck,
  alert: AlertTriangle,
};

/** Bell in the portal top bar: opens a list of recent notifications, which arrive live. `onGreen`: white on the green phone app bar. */
export function NoticeBell({ notices, onRead, onGreen }: { notices: Notices | null; onRead: (id?: string) => void; onGreen?: boolean }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const items = notices?.items ?? [];
  const unread = notices?.unread ?? 0;

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-label={unread ? `Notifications, ${unread} new` : "Notifications"}
        aria-expanded={open}
        className={cn("relative grid size-9 place-items-center rounded-lg transition hover:bg-mint hover:text-primary", open ? "bg-mint text-primary" : "text-ink/70", onGreen && "max-lg:size-10 max-lg:rounded-full max-lg:bg-white/10 max-lg:text-white max-lg:hover:bg-white/15 max-lg:hover:text-white")}
      >
        <Bell className={cn("size-[18px]", onGreen && "max-lg:size-5")} />
        {unread > 0 && (
          <span className={cn("absolute -right-0.5 -top-0.5 grid min-w-[18px] place-items-center rounded-full bg-red-600 px-1 text-[10px] font-bold leading-[18px] text-white ring-2 ring-white", onGreen && "max-lg:ring-forest")}>
            {unread}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed inset-x-3 top-16 z-50 overflow-hidden rounded-2xl border-2 border-primary/20 bg-white shadow-[0_24px_48px_-18px_rgba(17,43,32,0.5)] sm:absolute sm:inset-x-auto sm:right-0 sm:top-11 sm:w-[380px]">
          <div className="flex items-center justify-between border-b-2 border-line px-4 py-3">
            <p className="text-[16px] font-extrabold text-ink">
              Notifications {unread > 0 && <span className="ml-1 rounded-full bg-red-50 px-2 py-0.5 text-[12px] font-bold text-red-700">{unread} new</span>}
            </p>
            {unread > 0 && (
              <button type="button" onClick={() => onRead()} className="inline-flex items-center gap-1 text-[13px] font-bold text-primary hover:underline">
                <CheckCheck className="size-4" /> Mark All Read
              </button>
            )}
          </div>
          {items.length ? (
            <ul className="max-h-[60vh] divide-y divide-line overflow-y-auto">
              {items.map((n) => {
                const Icon = icons[n.kind];
                return (
                  <li key={n.id}>
                    <Link
                      href={n.link ?? "#"}
                      onClick={() => {
                        if (!n.read) onRead(n.id);
                        setOpen(false);
                      }}
                      className={cn("flex gap-3 px-4 py-3 transition hover:bg-mint/60", !n.read && "bg-mint/40")}
                    >
                      <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", n.kind === "alert" ? "bg-red-50 text-red-700" : "bg-mint text-primary")}>
                        <Icon className="size-[18px]" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-start justify-between gap-2">
                          <span className={cn("text-[14px] text-ink", !n.read ? "font-extrabold" : "font-semibold")}>{n.title}</span>
                          {!n.read && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" aria-label="New" />}
                        </span>
                        <span className="block text-[13px] leading-5 text-ink/80">{n.text}</span>
                        <span className="block text-[12px] text-ink/60">{whenLabel(n.createdAt)}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="flex flex-col items-center gap-2 p-8 text-center">
              <BellOff className="size-6 text-ink/50" />
              <p className="text-[14px] text-ink/80">No notifications yet.</p>
            </div>
          )}
          <p className="border-t-2 border-line bg-gray-50 px-4 py-2 text-[12px] text-ink/70">New updates show here as they happen.</p>
        </div>
      )}
    </div>
  );
}
