"use client";

import Link from "next/link";
import { MapPinned } from "lucide-react";
import { VendorCard } from "@/components/cards";
import type { Point } from "@/components/pin-map";
import { outlineBtn, portalCard } from "@/components/portal-ui";
import { useApi } from "@/lib/use-api";
import { toVendor, type ApiVendorCard } from "@/lib/vendor-cards";
import { cn } from "@/lib/utils";

/** How far from home the list looks. */
const NEAR_KM = 10;

/** The best professionals near the customer's home pin: Featured and Verified first, then rating, then distance. */
export function NearHome() {
  const me = useApi<{ location: Point | null }>("/customer/profile");
  const home = me.data?.location;
  if (!me.data) return null; // the page's other parts show loading and errors
  if (!home) {
    return (
      <section className={cn(portalCard, "flex flex-col gap-3 p-4 sm:flex-row sm:items-center")}>
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-mint text-primary"><MapPinned className="size-5" /></span>
        <p className="flex-1 text-[14px] text-ink/80">
          <span className="block text-[16px] font-bold text-ink">See the best professionals near your home</span>
          Put your home on the map once. Only you see it.
        </p>
        <Link href="/dashboard/profile" className={outlineBtn}>Add My Home</Link>
      </section>
    );
  }
  return <NearList home={home} />;
}

function NearList({ home }: { home: Point }) {
  const { data } = useApi<ApiVendorCard[]>(`/vendors?lat=${home.lat}&lng=${home.lng}&radiusKm=${NEAR_KM}&sort=best`);
  if (!data) return null;
  return (
    <section>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-[18px] font-extrabold tracking-tight text-ink">Best Professionals Near Your Home</h3>
        <Link href="/vendors" className="text-[14px] font-bold text-primary hover:underline">See all</Link>
      </div>
      {data.length ? (
        <div className="grid gap-3 lg:grid-cols-2">
          {data.slice(0, 6).map((v) => (
            <VendorCard key={v.id} v={toVendor(v)} />
          ))}
        </div>
      ) : (
        <p className={cn(portalCard, "p-4 text-[14px] text-ink/80")}>No professionals within {NEAR_KM} km of your home yet. Try Find a Professional to search by area.</p>
      )}
    </section>
  );
}
