"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useSession } from "@/lib/session";

export function OpenMessages() {
  const { session } = useSession();
  const router = useRouter();
  const query = useSearchParams().toString();

  useEffect(() => {
    if (!session) return;
    const base = session.role === "vendor" ? "/vendor/messages" : session.role === "admin" ? "/admin" : "/dashboard/messages";
    router.replace(query && session.role !== "admin" ? `${base}?${query}` : base);
  }, [session, router, query]);

  return (
    <div className="grid min-h-[50vh] place-items-center">
      <Loader2 className="size-7 animate-spin text-primary" aria-label="Opening messages" />
    </div>
  );
}
