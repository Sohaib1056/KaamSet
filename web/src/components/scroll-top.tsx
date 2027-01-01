"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/**
 * Opens every new screen at its very top, as an app does. Next.js scrolls only to the part of the page that changed,
 * which can leave a screen opened a little way down under the app bar. Back and forward keep where you were.
 */
export function ScrollTop() {
  const path = usePathname();
  const back = useRef(false);

  useEffect(() => {
    const onPop = () => (back.current = true);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    if (back.current) {
      back.current = false;
      return;
    }
    if (!window.location.hash) window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [path]);

  return null;
}
