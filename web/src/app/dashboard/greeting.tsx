"use client";

import { useSession } from "@/lib/session";
import { cn } from "@/lib/utils";

export function Greeting({ className }: { className?: string }) {
  const { session } = useSession();
  const first = session && session.name !== "KaamSet user" ? session.name.split(" ")[0] : "";
  return (
    <h2 className={cn("text-[26px] font-extrabold leading-tight tracking-tight text-ink", className)}>
      Assalam o alaikum{first ? `, ${first}` : ""}
    </h2>
  );
}
