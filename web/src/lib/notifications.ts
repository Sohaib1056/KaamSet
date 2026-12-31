"use client";

import { useEffect } from "react";
import { api } from "./api";
import { useRealtime } from "./realtime";
import { useSession } from "./session";
import { useApi } from "./use-api";

export type NoticeKind = "booking" | "message" | "offer" | "review" | "plan" | "check" | "alert";

export type Notice = { id: string; kind: NoticeKind; title: string; text: string; link: string | null; read: boolean; createdAt: string };

/** GET /notifications: the bell, how many chat messages are unread and, for a professional, how many booking requests wait. */
export type Notices = { unread: number; unreadMessages: number; newRequests?: number; items: Notice[] };

const REFRESH = "kaamset-notices";

/** Asks every open bell to load again, e.g. after a chat was read. */
export const refreshNotices = () => window.dispatchEvent(new Event(REFRESH));

/** The signed-in user's notices, kept up to date live. */
export function useNotices() {
  const { session } = useSession();
  const { data, setData, reload } = useApi<Notices>(session ? "/notifications" : null);
  useRealtime("notification:new", reload);
  useRealtime("message:new", reload);
  useEffect(() => {
    window.addEventListener(REFRESH, reload);
    return () => window.removeEventListener(REFRESH, reload);
  }, [reload]);

  /** Marks one notice (or all) read here at once, then on the API. */
  const read = (id?: string) => {
    setData((d) => d && { ...d, unread: id ? Math.max(0, d.unread - (d.items.some((n) => n.id === id && !n.read) ? 1 : 0)) : 0, items: d.items.map((n) => (!id || n.id === id ? { ...n, read: true } : n)) });
    void api(id ? `/notifications/${id}/read` : "/notifications/read", { method: "POST" }).catch(() => {});
  };

  return { notices: data, read };
}
