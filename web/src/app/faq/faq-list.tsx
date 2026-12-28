"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, MessageCircleQuestion, Minus, Plus, Search } from "lucide-react";
import { cn } from "@/lib/utils";

type Topic = "Getting started" | "Booking" | "Payments" | "Trust and safety" | "For professionals";

const faqs: { topic: Topic; q: string; a: string }[] = [
  { topic: "Getting started", q: "What is KaamSet?", a: "KaamSet helps you find checked local professionals in Gujranwala, such as plumbers, electricians, cleaners and tutors, and contact them in one place." },
  { topic: "Getting started", q: "Do I need an account?", a: "You can browse services and profiles without an account. To book, chat or post your need, you need a free account. It takes a minute with your email and mobile number." },
  { topic: "Getting started", q: "Which areas do you cover?", a: "We are starting in Gujranwala. New areas and cities will open step by step." },
  { topic: "Booking", q: "How do I book a professional?", a: "Open a professional's profile, sign in, then choose a service, day and time. They confirm your request, usually within an hour." },
  { topic: "Booking", q: "What is the difference between booking and posting a job?", a: "Booking is for quick jobs with a professional you choose. Posting a job is for bigger work: you describe it once and several professionals send you offers." },
  { topic: "Booking", q: "Can I cancel a booking?", a: "Yes. Cancel from your portal or tell the professional in chat as early as you can." },
  { topic: "Payments", q: "How do I pay?", a: "You pay the professional directly, in cash, once the work is done. KaamSet does not take payments online." },
  { topic: "Payments", q: "How is the price decided?", a: "There are no fixed prices on KaamSet. The professional checks the work and agrees the price with you before starting. Extra work needs your approval first." },
  { topic: "Payments", q: "Does KaamSet charge customers?", a: "No. Using KaamSet is free for customers." },
  { topic: "Trust and safety", q: "Are professionals verified?", a: "There are four levels of checks: phone, CNIC, business and skills. Each profile shows exactly which checks were done." },
  { topic: "Trust and safety", q: "What if something goes wrong?", a: "Contact our support team from the Contact page. We will help you sort it out with the professional." },
  { topic: "Trust and safety", q: "Are the reviews real?", a: "Only customers who booked through KaamSet can leave a review for that job." },
  { topic: "For professionals", q: "How do I join as a professional?", a: "Register free and add your profile, services, areas and visit times. The free Basic plan has 1 service and 3 booking requests a month. To add more services, get verified and take every request, choose a paid plan." },
  { topic: "For professionals", q: "Do you take commission?", a: "No. Customers pay you directly in cash and you keep it all. You only pay for your monthly plan." },
  { topic: "For professionals", q: "What do paid plans include?", a: "Verified: checks, trust badges, photos of past work, unlimited booking requests and offers on customers' needs. Featured: everything in Verified, plus top of search, home page, customer suggestions and AI tools." },
  { topic: "For professionals", q: "How do I upgrade my plan?", a: "Request an upgrade from your dashboard or the Contact page. Our team activates it for you. No online payment is needed." },
];

const topics: ("All" | Topic)[] = ["All", "Getting started", "Booking", "Payments", "Trust and safety", "For professionals"];

export function FaqList() {
  const [topic, setTopic] = useState<"All" | Topic>("All");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(faqs[0].q);

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return faqs.filter((f) => (topic === "All" || f.topic === topic) && (!term || `${f.q} ${f.a}`.toLowerCase().includes(term)));
  }, [topic, q]);

  return (
    <div className="container-page py-10 md:py-12">
      <div className="mx-auto max-w-3xl">
        <label className="relative block">
          <span className="sr-only">Search questions</span>
          <Search className="pointer-events-none absolute left-5 top-1/2 size-5 -translate-y-1/2 text-muted" aria-hidden />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search a question, e.g. payment"
            className="h-14 w-full rounded-full border-2 border-primary/20 bg-white pl-13 pr-5 text-[15px] text-ink shadow-[0_14px_34px_-16px_rgba(17,43,32,0.4)] outline-none transition placeholder:text-muted focus:border-primary"
          />
        </label>

        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {topics.map((t) => (
            <button
              key={t}
              onClick={() => setTopic(t)}
              className={cn(
                "h-10 rounded-full border-2 px-4 text-sm font-semibold transition",
                topic === t ? "border-primary bg-primary text-white" : "border-primary/20 bg-white text-ink hover:border-primary/50",
              )}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="mt-7 space-y-3">
          {list.map((f) => {
            const isOpen = open === f.q;
            return (
              <div
                key={f.q}
                className={cn(
                  "rounded-2xl border-2 bg-white transition",
                  isOpen ? "border-primary/50 shadow-[0_14px_34px_-16px_rgba(17,43,32,0.5)]" : "border-primary/15 hover:border-primary/40",
                )}
              >
                <button
                  onClick={() => setOpen(isOpen ? null : f.q)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                  aria-expanded={isOpen}
                >
                  <span>
                    <span className="block text-xs font-bold uppercase tracking-[0.1em] text-primary">{f.topic}</span>
                    <span className="mt-0.5 block text-[16px] font-bold text-ink md:text-[17px]">{f.q}</span>
                  </span>
                  <span className={cn("grid size-9 shrink-0 place-items-center rounded-full transition", isOpen ? "bg-primary text-white" : "bg-mint text-primary")}>
                    {isOpen ? <Minus className="size-4" /> : <Plus className="size-4" />}
                  </span>
                </button>
                {isOpen && <p className="px-5 pb-5 text-[15px] leading-7 text-ink/75">{f.a}</p>}
              </div>
            );
          })}
          {list.length === 0 && (
            <p className="rounded-2xl border-2 border-dashed border-primary/20 p-8 text-center text-ink/70">
              No questions match. Try another word, or ask our team below.
            </p>
          )}
        </div>

        <div className="mt-10 flex flex-col items-center gap-5 rounded-3xl bg-gradient-to-br from-forest via-[#145c32] to-primary p-7 text-center text-white sm:flex-row sm:text-left md:p-8">
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white/15">
            <MessageCircleQuestion className="size-7" aria-hidden />
          </span>
          <div className="flex-1">
            <p className="text-[20px] font-bold">Still have a question?</p>
            <p className="text-white/85">Our team in Gujranwala is happy to help.</p>
          </div>
          <Link href="/contact" className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-7 font-bold text-ink transition hover:bg-white/90">
            Contact Us <ArrowRight className="size-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
