"use client";

import { ShieldCheck } from "lucide-react";
import { LoadState, PageHeader, PlanLock, portalCard } from "@/components/portal-ui";
import { sendForm } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import type { VerificationOverview } from "@/lib/vendor-api";
import { verificationLevels } from "@/lib/vendor-portal";
import { LevelCard, type Sending } from "./level-card";

export function VerificationView() {
  const overview = useApi<VerificationOverview>("/vendor/verification");
  if (!overview.data) return <LoadState error={overview.error} onRetry={overview.reload} />;
  const { locked, levels } = overview.data;
  const done = levels.filter((l) => l.state === "approved").length;

  async function send(level: number, { files, note }: Sending) {
    // Each file goes with its document's name, in the same order.
    const fields: [string, File | string][] = files.flatMap(([label, file]): [string, File | string][] => [["files", file], ["labels", label]]);
    if (note) fields.push(["note", note]);
    overview.setData(await sendForm<VerificationOverview>(`/vendor/verification/${level}`, fields));
  }

  return (
    <div className="mx-auto max-w-[1180px] space-y-4">
      <PageHeader title="Verification" subtitle="Each level our team checks adds a trust badge to your profile." />

      {locked && <PlanLock plan="Verified" text="Upgrade to send your documents. Our team then checks each level and adds your badges." />}

      <section className={`${portalCard} flex flex-col gap-4 p-4 sm:flex-row sm:items-center`}>
        <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary text-white">
          <ShieldCheck className="size-6" />
        </span>
        <div className="flex-1">
          <p className="text-[18px] font-extrabold tracking-tight text-ink">
            {done} of {levels.length} levels complete
          </p>
          <p className="text-[14px] text-ink/80">Your documents are private. Only our verification team can see them.</p>
        </div>
        <div className="flex gap-1.5">
          {levels.map((l) => (
            <span key={l.level} className={`h-2.5 w-10 rounded-full ${l.state === "approved" ? "bg-brand" : "bg-gray-200"}`} />
          ))}
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        {levels.map((l) => {
          const copy = verificationLevels.find((c) => c.level === l.level);
          return copy && <LevelCard key={l.level} copy={copy} level={l} locked={locked} onSend={(s) => send(l.level, s)} />;
        })}
      </div>
    </div>
  );
}
