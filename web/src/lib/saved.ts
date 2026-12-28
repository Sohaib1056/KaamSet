"use client";

import { useEffect, useSyncExternalStore } from "react";
import { api } from "./api";
import { toVendor, type ApiVendorCard } from "./vendor-cards";
import type { Vendor } from "./data";

/* Professionals the signed-in customer saved, kept on KaamSet (GET /saved) and shared by every heart on the page. */

type State = { vendors: Vendor[] | null };

let state: State = { vendors: null };
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();
const empty: State = { vendors: null };

function set(next: State) {
  state = next;
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

function load() {
  loading ??= api<ApiVendorCard[]>("/saved")
    .then((cards) => set({ vendors: cards.map(toVendor) }))
    .catch(() => set({ vendors: state.vendors ?? [] }))
    .finally(() => (loading = null));
  return loading;
}

/** Only customers have saved professionals: pass `enabled` false for anyone else. */
export function useSaved(enabled = true) {
  const snap = useSyncExternalStore(subscribe, () => state, () => empty);
  useEffect(() => {
    if (enabled) void load();
  }, [enabled]);

  const ids = snap.vendors?.map((v) => v.id) ?? [];
  const toggle = async (id: string) => {
    const saved = ids.includes(id);
    // Show the change at once; the list catches up when the API answers.
    if (saved) set({ vendors: state.vendors?.filter((v) => v.id !== id) ?? null });
    try {
      await api(`/saved/${encodeURIComponent(id)}`, { method: saved ? "DELETE" : "PUT" });
    } finally {
      await load();
    }
  };
  return { ready: snap.vendors !== null, ids, vendors: snap.vendors ?? [], toggle };
}
