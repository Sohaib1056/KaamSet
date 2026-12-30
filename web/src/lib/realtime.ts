"use client";

import { useEffect, useRef } from "react";
import { io, type Socket } from "socket.io-client";
import { useSession } from "./session";

/** What the API pushes. It only says that something changed; screens load the new data themselves. */
export type RealtimeEvents = {
  "message:new": { conversationId: string };
  "notification:new": { link: string | null };
};

let socket: Socket | null = null;
let users = 0;

/** One socket per tab, opened by the first screen that listens and closed after the last one stops. */
function acquire() {
  users += 1;
  // Same origin as the page: Next forwards /api/v1 to the API, so the sign-in cookie goes with it.
  socket ??= io({
    path: "/api/v1/socket.io",
    addTrailingSlash: false,
    withCredentials: true,
    // On Vercel a WebSocket can never connect, so do not try (it only fills the console with errors).
    ...(process.env.NEXT_PUBLIC_SOCKET_POLLING && { transports: ["polling"] }),
  });
  return socket;
}

function release() {
  users -= 1;
  if (users > 0) return;
  socket?.disconnect();
  socket = null;
  users = 0;
}

/** Runs `handler` whenever the API pushes `event` to this signed-in user. */
export function useRealtime<E extends keyof RealtimeEvents>(event: E, handler: (payload: RealtimeEvents[E]) => void) {
  const { session } = useSession();
  const signedIn = !!session;
  const latest = useRef(handler);
  useEffect(() => {
    latest.current = handler;
  });

  useEffect(() => {
    if (!signedIn) return;
    const s = acquire();
    const listener = (payload: RealtimeEvents[E]) => latest.current(payload);
    s.on(event as string, listener);
    return () => {
      s.off(event as string, listener);
      release();
    };
  }, [signedIn, event]);
}
