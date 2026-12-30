import type { Metadata } from "next";
import { listCategories } from "@/lib/catalog";
import { ServicesExplorer } from "./services-explorer";

export const metadata: Metadata = { title: "All Services" };

export default async function ServicesPage() {
  const categories = await listCategories();
  return (
    <>
      <section className="relative overflow-hidden bg-gradient-to-br max-md:rounded-b-[28px] md:-mt-[84px] from-forest via-[#145c32] to-primary text-white">
        <div className="pointer-events-none absolute -left-20 -top-24 size-72 rounded-full bg-brand/25 blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute -bottom-28 -right-16 size-80 rounded-full bg-brand/20 blur-3xl" aria-hidden />
        <div className="container-page relative pb-10 pt-6 text-center md:pb-12 md:pt-[124px]">
          <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-[#86efac] max-md:hidden">KaamSet services</p>
          <h1 className="mx-auto mt-2 max-w-3xl text-[24px] font-extrabold leading-[1.15] tracking-[-0.02em] md:text-[42px]">
            All Services
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-[15px] leading-7 text-white/85 md:text-[17px]">
            Choose a service and find trusted professionals near you.
          </p>
        </div>
      </section>
      <ServicesExplorer categories={categories} />
    </>
  );
}
