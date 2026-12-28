import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CircleHelp, Flag, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { cardClass, GreenHero } from "@/components/green-hero";
import { siteInfo } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import { ContactForm } from "./contact-form";

export const metadata: Metadata = { title: "Contact" };

/** "03001234567" → "0300 1234567". */
const showPhone = (p: string) => p.replace(/^(\d{4})(\d{7})$/, "$1 $2");

const quick = [
  { icon: CircleHelp, title: "Read the FAQs", text: "Quick answers to common questions.", href: "/faq" },
  { icon: Flag, title: "How KaamSet Works", text: "Booking, offers and payments explained.", href: "/how-it-works" },
];

export default async function ContactPage() {
  // Set by the admin in Settings → Website Contact Details.
  const { contact } = await siteInfo();
  const ways = [
    { icon: Phone, label: "Call us", value: showPhone(contact.phone), href: `tel:${contact.phone}` },
    { icon: MessageCircle, label: "WhatsApp", value: showPhone(contact.whatsapp), href: `https://wa.me/92${contact.whatsapp.replace(/^0/, "")}` },
    { icon: Mail, label: "Email", value: contact.email, href: `mailto:${contact.email}` },
    { icon: MapPin, label: "Office", value: `${contact.address}, Pakistan`, href: null },
  ];
  return (
    <>
      <GreenHero title="Contact us" subtitle="Questions or problems? We usually reply within one working day." />

      {/* Ways to reach us */}
      <section className="container-page pt-10 md:pt-12">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ways.map(({ icon: Icon, label, value, href }) => (
            <div key={label} className={cn(cardClass, "relative flex items-center gap-4 p-5", href && "transition hover:border-primary/50")}>
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary text-white">
                <Icon className="size-5" aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-bold uppercase tracking-[0.1em] text-primary">{label}</span>
                <span className="block truncate text-[16px] font-bold text-ink">
                  {href ? (
                    <a href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className="after:absolute after:inset-0">
                      {value}
                    </a>
                  ) : (
                    value
                  )}
                </span>
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Form + help */}
      <section className="container-page grid gap-6 py-10 md:py-12 lg:grid-cols-[1fr_380px]">
        <ContactForm />
        <aside className="space-y-4">
          <div className="relative aspect-[16/10] overflow-hidden rounded-3xl bg-mint shadow-[0_24px_50px_-28px_rgba(17,43,32,0.5)]">
            <Image src="/images/contact-support.jpg" alt="KaamSet support team member" fill quality={90} sizes="(max-width: 1024px) 100vw, 380px" className="object-cover" />
          </div>
          <div className={cn(cardClass, "p-5")}>
            <p className="font-bold text-ink">Local support team</p>
            <p className="mt-1 text-[15px] text-ink/70">Real people in Gujranwala who speak Urdu and English.</p>
          </div>
          {quick.map(({ icon: Icon, title, text, href }) => (
            <Link key={title} href={href} className={cn(cardClass, "group flex items-center gap-4 p-5 transition hover:border-primary/50")}>
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-mint text-primary">
                <Icon className="size-5" aria-hidden />
              </span>
              <span className="flex-1">
                <span className="block font-bold text-ink">{title}</span>
                <span className="text-sm text-ink/70">{text}</span>
              </span>
              <ArrowRight className="size-5 text-primary transition group-hover:translate-x-1" aria-hidden />
            </Link>
          ))}
        </aside>
      </section>
    </>
  );
}
