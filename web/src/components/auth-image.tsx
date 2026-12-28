"use client";

import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";

/** Photo beside the sign in / sign up form. Follows the chosen account type, with no text on top. */
export function AuthImage() {
  const params = useSearchParams();
  const vendor = params.get("role") === "vendor" || !!params.get("next")?.startsWith("/vendor");
  return (
    <div className="relative hidden aspect-[5/4] w-full overflow-hidden rounded-3xl bg-mint shadow-[0_24px_50px_-28px_rgba(17,43,32,0.5)] lg:block">
      <Image
        src="/images/auth-customer.jpg"
        alt="A customer checking a professional's profile with KaamSet"
        fill
        quality={90}
        sizes="50vw"
        className={cn("object-cover object-center transition-opacity duration-500", vendor ? "opacity-0" : "opacity-100")}
        priority
      />
      <Image
        src="/images/bv-hero.jpg"
        alt="A KaamSet professional"
        fill
        quality={90}
        sizes="50vw"
        className={cn("object-cover object-[center_20%] transition-opacity duration-500", vendor ? "opacity-100" : "opacity-0")}
      />
    </div>
  );
}
