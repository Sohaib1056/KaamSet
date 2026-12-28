"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { ApiUser } from "./api";

/**
 * The real sign-in lives in an HttpOnly cookie set by the API. This keeps a copy of
 * who is signed in (name, email, role) so pages can render at once. Nothing secret is stored here.
 */
export type Role = "customer" | "vendor" | "admin";
/** Accounts sign in with email. The mobile number is kept for contact only (no SMS codes for now). */
export type Session = { role: Role; name: string; email: string; phone?: string; photo?: string | null };

/** Where each kind of account lands after signing in. */
export const portalHome = (role: Role) => (role === "vendor" ? "/vendor/dashboard" : role === "admin" ? "/admin" : "/dashboard");

const KEY = "kaamset-session";
const EVENT = "kaamset-session";

function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(EVENT, cb);
  };
}

const noop = () => () => {};

/** Remembers the account the API just signed in. */
export const signInAs = (u: ApiUser) => signIn({ role: u.role, name: u.name, email: u.email, phone: u.phone ?? undefined, photo: u.photo });

export function signIn(s: Session) {
  localStorage.setItem(KEY, JSON.stringify(s));
  window.dispatchEvent(new Event(EVENT));
}

let leaving = false;

/** Sign out and go to a public page, without the portal guard sending you to the sign-in page first. */
export function signOutTo(path: string) {
  leaving = true;
  signOut();
  window.location.assign(path);
}

export const isLeaving = () => leaving;

/** Ends the session on the API too, then forgets it here. */
export function signOut() {
  void fetch("/api/v1/auth/sign-out", { method: "POST", credentials: "same-origin", keepalive: true }).catch(() => {});
  forgetSession();
}

/** Forgets the account here only, e.g. when the API says the session has ended. */
export function forgetSession() {
  localStorage.removeItem(KEY);
  window.dispatchEvent(new Event(EVENT));
}

/** `ready` is false during server render and hydration, so never redirect before it is true. */
export function useSession() {
  const ready = useSyncExternalStore(noop, () => true, () => false);
  const raw = useSyncExternalStore(subscribe, () => localStorage.getItem(KEY), () => null);
  const session = useMemo<Session | null>(() => {
    if (!raw) return null;
    try {
      return JSON.parse(raw) as Session;
    } catch {
      return null;
    }
  }, [raw]);
  return { ready, session };
}

/** Only allow redirects to pages on this site. */
export function safeNext(next: string | null | undefined, fallback: string) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : fallback;
}

/** Link to sign up first, then continue to `next`. */
export const signUpTo = (next: string) => `/register?next=${encodeURIComponent(next)}`;
export const signInTo = (next: string) => `/login?next=${encodeURIComponent(next)}`;

/** Basic email shape check; the backend does the real check. */
export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
