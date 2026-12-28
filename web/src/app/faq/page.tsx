import type { Metadata } from "next";
import { GreenHero } from "@/components/green-hero";
import { FaqList } from "./faq-list";

export const metadata: Metadata = { title: "FAQs" };

export default function FaqPage() {
  return (
    <>
      <GreenHero title="Frequently asked questions" subtitle="Quick answers about booking, payments and joining KaamSet." />
      <FaqList />
    </>
  );
}
