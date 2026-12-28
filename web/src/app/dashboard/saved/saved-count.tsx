"use client";

import { useSaved } from "@/lib/saved";

export function SavedCount() {
  const { ready, ids } = useSaved();
  return <>{ready ? ids.length : "–"}</>;
}
