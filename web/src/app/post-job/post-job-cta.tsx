"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { signInTo, signUpTo, useSession } from "@/lib/session";
import { cn } from "@/lib/utils";

const FORM = "/dashboard/post-job";

/** Signed in: go straight to the form in the portal. Otherwise: sign up first. */
/** `app`: the phone bar version, one wide button (and a small sign-in link). */
export function PostJobCta({ className, light, app }: { className?: string; light?: boolean; app?: boolean }) {
  const { session } = useSession();
  if (app)
    return session?.role === "customer" ? (
      <Link href={FORM} className="flex h-12 items-center justify-center gap-2 rounded-xl bg-primary text-[15px] font-bold text-white active:bg-primary-hover">
        Post your need <ArrowRight className="size-4" />
      </Link>
    ) : (
      <div className="flex gap-2">
        <Link href={signInTo(FORM)} className="flex h-12 items-center justify-center rounded-xl border-2 border-primary px-4 text-[15px] font-bold text-primary active:bg-mint">
          Sign in
        </Link>
        <Link href={signUpTo(FORM)} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-primary text-[15px] font-bold text-white active:bg-primary-hover">
          Sign up and post <ArrowRight className="size-4" />
        </Link>
      </div>
    );
  const primary = cn(
    "inline-flex h-12 items-center gap-2 rounded-full px-7 font-bold transition",
    light ? "bg-white text-ink hover:bg-white/90" : "bg-primary text-white hover:bg-primary-hover",
  );
  const secondary = cn(
    "inline-flex h-12 items-center rounded-full border-2 px-7 font-bold transition",
    light ? "border-white/70 text-white hover:bg-white/10" : "border-primary text-primary hover:bg-mint",
  );

  return (
    <div className={cn("flex flex-wrap gap-3", className)}>
      {session?.role === "customer" ? (
        <Link href={FORM} className={primary}>
          Post your need <ArrowRight className="size-4" />
        </Link>
      ) : (
        <>
          <Link href={signUpTo(FORM)} className={primary}>
            Sign up to post your need <ArrowRight className="size-4" />
          </Link>
          <Link href={signInTo(FORM)} className={secondary}>
            Sign in
          </Link>
        </>
      )}
    </div>
  );
}
