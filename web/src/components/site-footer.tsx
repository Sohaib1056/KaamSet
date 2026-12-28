import Link from "next/link";
import { MapPin } from "lucide-react";
import { LogoMark } from "./logo";

const cols = [
  { title: "Services", links: [["Plumbing", "/vendors?category=plumbing"], ["Electrical", "/vendors?category=electrical"], ["AC Repair", "/vendors?category=ac-repair"], ["Cleaning", "/vendors?category=cleaning"], ["All Services", "/services"]] },
  { title: "For Vendors", links: [["Become a Vendor", "/become-vendor"], ["Vendor Guidelines", "/vendor-guidelines"]] },
  { title: "Company", links: [["About Us", "/about"], ["How It Works", "/how-it-works"], ["Post Your Need", "/post-job"]] },
  { title: "Help", links: [["FAQs", "/faq"], ["Contact Support", "/contact"]] },
];

// Add each page's address when KaamSet's social accounts exist; until then the icon shows without a link.
const social: { name: string; href: string; path: string; bg: string }[] = [
  { name: "Instagram", href: "", bg: "bg-[radial-gradient(circle_at_30%_107%,#fdf497_0%,#fdf497_5%,#fd5949_45%,#d6249f_60%,#285AEB_90%)]", path: "M12 7.4a4.6 4.6 0 1 0 0 9.2 4.6 4.6 0 0 0 0-9.2Zm0 7.6a3 3 0 1 1 0-6 3 3 0 0 1 0 6Zm4.8-8.9a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2ZM12 2.5c-2.6 0-2.9 0-3.9.1-3.5.2-5.4 2.1-5.6 5.6-.1 1-.1 1.3-.1 3.8s0 2.9.1 3.9c.2 3.5 2.1 5.4 5.6 5.6 1 .1 1.3.1 3.9.1s2.9 0 3.9-.1c3.5-.2 5.4-2.1 5.6-5.6.1-1 .1-1.3.1-3.9s0-2.9-.1-3.8c-.2-3.5-2.1-5.4-5.6-5.6-1-.1-1.3-.1-3.9-.1Zm0 1.7c2.5 0 2.8 0 3.8.1 2.6.1 3.8 1.3 3.9 3.9.1 1 .1 1.3.1 3.8s0 2.8-.1 3.8c-.1 2.6-1.3 3.8-3.9 3.9-1 .1-1.3.1-3.8.1s-2.8 0-3.8-.1c-2.6-.1-3.8-1.3-3.9-3.9-.1-1-.1-1.3-.1-3.8s0-2.8.1-3.8c.1-2.6 1.3-3.8 3.9-3.9 1-.1 1.3-.1 3.8-.1Z" },
  { name: "Facebook", href: "", bg: "bg-[#1877F2]", path: "M13.5 21.5v-8h2.7l.4-3.2h-3.1V8.3c0-.9.3-1.5 1.6-1.5h1.6V3.9c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1v2.4H7.6v3.2h2.7v8h3.2Z" },
  { name: "YouTube", href: "", bg: "bg-[#FF0000]", path: "M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.3 5 12 5 12 5s-6.3 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2C2 8.8 2 12 2 12s0 3.2.4 4.8a2.5 2.5 0 0 0 1.8 1.8C5.7 19 12 19 12 19s6.3 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8c.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8ZM10 15V9l5.2 3L10 15Z" },
  { name: "LinkedIn", href: "", bg: "bg-[#0A66C2]", path: "M6.9 8.7H3.7v11h3.2v-11ZM5.3 3.5a1.9 1.9 0 1 0 0 3.8 1.9 1.9 0 0 0 0-3.8Zm14.9 9.5c0-3-1.6-4.5-3.9-4.5-1.8 0-2.6 1-3.1 1.7V8.7H10v11h3.2v-5.5c0-1.4.3-2.8 2-2.8s1.7 1.6 1.7 2.9v5.4h3.2V13Z" },
];

export function SiteFooter() {
  return (
    <footer className="relative mt-auto overflow-hidden bg-forest pb-16 text-white md:pb-0">
      {/* Bright accent line and soft glow */}
      <div className="h-1 bg-gradient-to-r from-brand via-[#86efac] to-brand" aria-hidden />
      <div className="pointer-events-none absolute -right-40 -top-40 size-[520px] rounded-full bg-brand/20 blur-3xl" aria-hidden />
      <div className="pointer-events-none absolute -bottom-48 -left-40 size-[420px] rounded-full bg-brand/10 blur-3xl" aria-hidden />

      {/* Company name in the background, sitting at the bottom of the footer */}
      <p
        className="pointer-events-none absolute inset-x-0 bottom-0 translate-y-[18%] select-none bg-gradient-to-b from-white/[0.10] to-white/[0.01] bg-clip-text text-center text-[21vw] font-extrabold leading-none tracking-[-0.06em] text-transparent"
        aria-hidden
      >
        KaamSet
      </p>

      <div className="container-page relative z-10">
        {/* Links */}
        <div className="grid gap-8 pb-9 pt-10 lg:grid-cols-[1.1fr_2.4fr] lg:gap-14 md:pt-12">
          <div>
            <Link href="/" className="inline-flex items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-4 focus-visible:ring-offset-forest" aria-label="KaamSet home">
              <LogoMark className="h-10" />
              <span className="text-[26px] font-extrabold tracking-tight">KaamSet</span>
            </Link>
            <p className="mt-4 max-w-[340px] text-[15px] leading-7 text-white/90">
              Your local service marketplace. Find trusted professionals for home repairs, maintenance and everyday tasks.
            </p>
            <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-sm font-semibold text-[#86efac]">
              <MapPin className="size-4" aria-hidden /> Now Live in Gujranwala
            </p>
            <ul className="mt-6 flex gap-2.5" aria-label="Social media">
              {social.map((s) => {
                const icon = (
                  <svg viewBox="0 0 24 24" className="size-[18px]" fill="currentColor" aria-hidden>
                    <path d={s.path} />
                  </svg>
                );
                const cls = `grid size-11 place-items-center rounded-full text-white shadow-[0_6px_16px_-6px_rgba(0,0,0,0.5)] transition hover:-translate-y-0.5 hover:brightness-110 ${s.bg}`;
                return (
                  <li key={s.name}>
                    {s.href ? (
                      <a href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.name} className={cls}>{icon}</a>
                    ) : (
                      <span aria-label={`${s.name} (coming soon)`} title={`${s.name}: coming soon`} className={cls}>{icon}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
            {cols.map((c) => (
              <nav key={c.title} aria-label={c.title}>
                <h3 className="mb-4 text-[13px] font-extrabold uppercase tracking-[0.14em] text-[#4ade80]">{c.title}</h3>
                <ul className="space-y-2.5 text-[15px] font-medium text-white">
                  {c.links.map(([label, href]) => (
                    <li key={label}>
                      <Link href={href} className="inline-flex items-center underline-offset-4 transition hover:underline">
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/20 py-5 text-[14px] font-medium text-white/90">
          <span>© 2026 KaamSet. All Rights Reserved.</span>
          <nav aria-label="Legal" className="flex items-center gap-5">
            <Link href="/privacy" className="underline-offset-4 transition hover:underline">Privacy</Link>
            <Link href="/terms" className="underline-offset-4 transition hover:underline">Terms</Link>
            <Link href="/contact" className="underline-offset-4 transition hover:underline">Contact</Link>
          </nav>
        </div>
      </div>

    </footer>
  );
}
