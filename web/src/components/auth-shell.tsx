import { Suspense } from "react";
import { AuthImage } from "./auth-image";

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="container-page grid gap-10 py-6 md:py-8 lg:grid-cols-2 lg:items-start">
      <div className="mx-auto w-full max-w-[420px]">
        <h1 className="text-[26px] font-bold leading-tight tracking-tight md:text-[32px]">{title}</h1>
        <span className="sr-only">{subtitle}</span>
        <div className="mt-5">
          <Suspense>{children}</Suspense>
        </div>
      </div>
      <Suspense fallback={<div className="hidden aspect-[5/4] w-full rounded-3xl bg-mint lg:block" />}>
        <AuthImage />
      </Suspense>
    </div>
  );
}
