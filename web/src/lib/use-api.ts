"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "./api";

/**
 * Loads a GET route for a signed-in screen (no route: nothing is loaded).
 * `setData` updates the page after a save without loading again; `reload` tries again.
 */
export function useApi<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(!!path);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!path) return;
    let current = true; // ignore an answer that arrives after the page moved on
    api<T>(path)
      .then((next) => {
        if (!current) return;
        setData(next);
        setError(null);
      })
      .catch((e: unknown) => {
        if (current) setError(e instanceof ApiError ? e.message : "Something went wrong. Please try again.");
      })
      .finally(() => {
        if (current) setLoading(false);
      });
    return () => {
      current = false;
    };
  }, [path, attempt]);

  const reload = useCallback(() => {
    if (!path) return;
    setLoading(true);
    setError(null);
    setAttempt((n) => n + 1);
  }, [path]);

  return { data, setData, error, loading, reload };
}
