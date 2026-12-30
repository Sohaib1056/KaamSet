import { Suspense } from "react";
import { AuthImage } from "./auth-image";
import { LogoMark } from "./logo";

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="container-page grid gap-10 py-6 max-md:py-5 md:py-8 lg:grid-cols-2 lg:items-start">
      <div className="mx-auto w-full max-w-[420px] max-md:rounded-3xl max-md:border max-md:border-line max-md:bg-white max-md:p-5 max-md:shadow-[0_14px_34px_-22px_rgba(17,43,32,0.5)]">
        {/* Phones: the app mark above the form */}
        <LogoMark className="mb-3 h-11 md:hidden" />
        <h1 className="text-[24px] font-bold leading-tight tracking-tight md:text-[32px]">{title}</h1>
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
