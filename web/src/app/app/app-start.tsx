"use client";

import { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BadgeCheck, HandCoins, Loader2, Search, Store } from "lucide-react";
import { LogoMark } from "@/components/logo";
import { portalHome, useSession } from "@/lib/session";

const points = [
  { icon: BadgeCheck, text: "Professionals checked by our team" },
  { icon: Search, text: "Plumbers, electricians, AC and more" },
  { icon: HandCoins, text: "Agree the price, pay cash after the work" },
];

export function AppStart() {
  const { ready, session } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (ready && session) router.replace(portalHome(session.role));
  }, [ready, session, router]);

  if (!ready || session) {
    return (
      <div className="grid min-h-dvh place-items-center bg-forest">
        <Loader2 className="size-8 animate-spin text-white" aria-label="Loading" />
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col bg-forest text-white">
      <div className="relative h-[42dvh] min-h-[260px] overflow-hidden rounded-b-[32px]">
        <Image src="/images/hero-mobile.jpg" alt="" fill priority sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-b from-forest/30 via-forest/10 to-forest" />
        <div className="absolute left-5 top-[calc(env(safe-area-inset-top)+16px)] flex items-center gap-2 rounded-xl bg-white/95 px-3 py-1.5">
          <LogoMark className="h-7" />
          <span className="text-[18px] font-extrabold tracking-tight text-ink">KaamSet</span>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-[480px] flex-1 flex-col px-5 pb-[calc(env(safe-area-inset-bottom)+20px)] pt-2">
        <h1 className="text-[30px] font-extrabold leading-[1.1] tracking-tight">Trusted professionals near you</h1>
        <p className="mt-2 text-[15px] text-white/80">Book a visit in Gujranwala in a few taps.</p>

        <ul className="mt-5 space-y-2.5">
          {points.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-3 text-[14px] font-semibold text-white/90">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white/10 text-[#86efac]"><Icon className="size-[18px]" /></span>
              {text}
            </li>
          ))}
        </ul>

        <div className="mt-auto space-y-3 pt-7">
          <Link href="/register?next=/dashboard" className="flex h-[54px] items-center justify-center rounded-2xl bg-brand text-[16px] font-extrabold text-forest active:scale-[0.99]">
            Create an Account
          </Link>
          <Link href="/login?next=/app" className="flex h-[54px] items-center justify-center rounded-2xl border-2 border-white/30 text-[16px] font-bold text-white active:bg-white/10">
            Sign In
          </Link>
          <div className="flex items-center justify-between pt-1 text-[14px]">
            <Link href="/vendors" className="font-bold text-[#86efac]">Browse professionals</Link>
            <Link href="/register?role=vendor" className="flex items-center gap-1.5 font-bold text-white/90">
              <Store className="size-4" /> I offer services
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
