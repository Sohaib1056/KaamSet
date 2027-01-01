/**
 * Green page heading used on inner pages. Sits under the floating navbar. Phones: the app bar already names the page,
 * so the green top keeps only the line under the title.
 */
export function GreenHero({
  eyebrow = "KaamSet",
  title,
  subtitle,
  children,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  children?: React.ReactNode;
}) {
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-forest via-[#145c32] to-primary text-white max-md:rounded-b-[28px] md:-mt-[84px]">
      <div className="pointer-events-none absolute -left-20 -top-24 size-72 rounded-full bg-brand/25 blur-3xl" aria-hidden />
      <div className="pointer-events-none absolute -bottom-28 -right-16 size-80 rounded-full bg-brand/20 blur-3xl" aria-hidden />
      <div className="container-page relative pb-6 pt-1 text-center max-md:text-left md:pb-12 md:pt-[124px]">
        <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-[#86efac] max-md:hidden">{eyebrow}</p>
        <h1 className="mx-auto mt-2 max-w-3xl text-[24px] font-extrabold leading-[1.15] tracking-[-0.02em] max-md:sr-only md:text-[42px]">{title}</h1>
        {subtitle && <p className="mx-auto max-w-xl text-[15px] leading-6 text-white/85 md:mt-3 md:text-[17px] md:leading-7">{subtitle}</p>}
        {children}
      </div>
    </section>
  );
}

/** Shared look for cards on inner pages. */
export const cardClass =
  "rounded-3xl border-2 border-primary/20 bg-white shadow-[0_14px_34px_-16px_rgba(17,43,32,0.5)]";
