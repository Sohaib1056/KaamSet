import Link from "next/link";
import { ArrowRight, FileText, Info } from "lucide-react";
import { cardClass, GreenHero } from "./green-hero";
import { cn } from "@/lib/utils";

export type InfoSection = { title: string; text: string; points?: string[] };

/** Policy page layout (privacy, terms): green heading, contents list and numbered sections. */
export function InfoPage({
  title,
  subtitle,
  sections,
  note,
  updated,
  summary,
}: {
  title: string;
  subtitle?: string;
  sections: InfoSection[];
  note?: string;
  updated?: string;
  summary?: string[];
}) {
  const id = (i: number) => `section-${i + 1}`;

  return (
    <>
      <GreenHero title={title} subtitle={subtitle}>
        {updated && (
          <p className="mx-auto mt-5 inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-sm font-semibold">
            <FileText className="size-4" aria-hidden /> Last updated {updated}
          </p>
        )}
      </GreenHero>

      <div className="container-page grid gap-8 py-10 md:py-12 lg:grid-cols-[280px_1fr] lg:gap-10">
        {/* Contents */}
        <aside className="hidden lg:block">
          <nav className={cn(cardClass, "sticky top-28 p-5")} aria-label="On this page">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-primary">On this page</p>
            <ol className="mt-3 space-y-1">
              {sections.map((s, i) => (
                <li key={s.title}>
                  <a href={`#${id(i)}`} className="flex gap-2.5 rounded-xl px-2.5 py-2 text-[14px] font-medium text-ink transition hover:bg-mint hover:text-primary">
                    <span className="font-bold text-primary">{i + 1}.</span> {s.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </aside>

        <div className="min-w-0 space-y-4">
          {note && (
            <p className="flex items-start gap-3 rounded-2xl border-2 border-warning/30 bg-warning-soft px-4 py-3 text-sm font-medium text-ink">
              <Info className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden /> {note}
            </p>
          )}

          {summary && (
            <div className="rounded-3xl bg-mint p-6">
              <p className="text-[17px] font-bold text-ink">In short</p>
              <ul className="mt-3 space-y-2">
                {summary.map((t) => (
                  <li key={t} className="flex items-start gap-2.5 text-[15px] text-ink/80">
                    <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden /> {t}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {sections.map((s, i) => (
            <section key={s.title} id={id(i)} className={cn(cardClass, "scroll-mt-28 p-6 md:p-7")}>
              <div className="flex items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-[15px] font-extrabold text-white">{i + 1}</span>
                <h2 className="text-[19px] font-bold text-ink md:text-[21px]">{s.title}</h2>
              </div>
              <p className="mt-3 text-[15px] leading-7 text-ink/75">{s.text}</p>
              {s.points && (
                <ul className="mt-3 space-y-2">
                  {s.points.map((p) => (
                    <li key={p} className="flex items-start gap-2.5 text-[15px] leading-6 text-ink/80">
                      <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden /> {p}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}

          <div className="flex flex-col items-center justify-between gap-5 rounded-3xl bg-gradient-to-br from-forest via-[#145c32] to-primary p-7 text-center text-white md:flex-row md:text-left">
            <div>
              <p className="text-[20px] font-bold">Questions about this page?</p>
              <p className="text-white/85">Our team is happy to explain anything.</p>
            </div>
            <Link href="/contact" className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-7 font-bold text-ink transition hover:bg-white/90">
              Contact Us <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
