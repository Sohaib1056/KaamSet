"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Download, Share, X } from "lucide-react";

type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

const HIDDEN_KEY = "kaamset-install-hidden";

/**
 * Registers the service worker and offers "Install App" on phones: a button where the browser allows it
 * (Android Chrome, Edge), and the Share → Add to Home Screen steps on iPhone. Hidden once installed or dismissed.
 */
export function InstallApp() {
  const path = usePathname();
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  const [ios, setIos] = useState(false);
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    if ("serviceWorker" in navigator) void navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});

    const installed = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    const dismissed = Number(localStorage.getItem(HIDDEN_KEY) ?? 0) > Date.now();
    if (installed || dismissed) return;

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPrompt(e as InstallPrompt);
      setHidden(false);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    // iPhone has no install prompt: show the steps instead, in Safari only, a few seconds after the page opens.
    const ua = navigator.userAgent;
    const iosTimer = /iPhone|iPad|iPod/.test(ua) && !/CriOS|FxiOS/.test(ua)
      ? setTimeout(() => { setIos(true); setHidden(false); }, 4000)
      : undefined;
    const onInstalled = () => setHidden(true);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      clearTimeout(iosTimer);
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (hidden || path.startsWith("/admin")) return null;

  /** Not now: ask again after two weeks. */
  const dismiss = () => {
    localStorage.setItem(HIDDEN_KEY, String(Date.now() + 14 * 24 * 3600 * 1000));
    setHidden(true);
  };

  async function install() {
    if (!prompt) return;
    await prompt.prompt();
    const { outcome } = await prompt.userChoice;
    setPrompt(null);
    if (outcome === "accepted") setHidden(true);
  }

  return (
    <div role="dialog" aria-label="Install the KaamSet app" className="fixed inset-x-3 bottom-[calc(80px+env(safe-area-inset-bottom))] z-40 mx-auto max-w-md rounded-2xl border border-line bg-white p-3 shadow-2xl shadow-ink/20 md:bottom-4 md:left-auto md:right-4 md:mx-0">
      <div className="flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element -- a small fixed icon */}
        <img src="/icons/icon-192.png" alt="" className="size-11 shrink-0 rounded-xl" />
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-extrabold text-ink">Get the KaamSet app</p>
          <p className="text-[13px] text-ink/75">
            {ios ? (
              <>Tap <Share className="inline size-3.5 align-[-2px]" aria-label="Share" /> then “Add to Home Screen”.</>
            ) : (
              "Opens faster, right from your home screen."
            )}
          </p>
        </div>
        {!ios && (
          <button type="button" onClick={() => void install()} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-primary px-3 text-[14px] font-bold text-white hover:bg-primary/90">
            <Download className="size-4" /> Install
          </button>
        )}
        <button type="button" onClick={dismiss} aria-label="Not now" className="grid size-8 shrink-0 place-items-center rounded-lg text-ink/60 hover:bg-gray-100">
          <X className="size-4" />
        </button>
      </div>
    </div>
  );
}
