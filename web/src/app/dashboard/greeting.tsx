"use client";

import { useSession } from "@/lib/session";

export function Greeting() {
  const { session } = useSession();
  const first = session && session.name !== "KaamSet user" ? session.name.split(" ")[0] : "";
  return (
    <h2 className="text-[26px] font-extrabold leading-tight tracking-tight text-ink">
      Assalam o alaikum{first ? `, ${first}` : ""}
    </h2>
  );
}
