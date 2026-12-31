"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CalendarCheck, ClipboardList, FileText, Search } from "lucide-react";
import { ChatBox } from "@/components/chat-box";

/** Customer messages: opened from a professional's profile with ?with=<their slug>, it starts that chat. */
export function ChatView() {
  const slug = useSearchParams().get("with");
  return (
    <ChatBox
      open={slug ? { vendor: slug } : null}
      hint="Agree the price here before work starts."
      links={(c) =>
        c.person.slug
          ? [
              { label: "Profile", href: `/vendors/${c.person.slug}` },
              // With a booking already made, the button opens it instead of starting another.
              c.booking
                ? { label: "Booking", href: `/dashboard/bookings/${c.booking.number}`, primary: true, icon: <ClipboardList className="size-4" /> }
                : { label: "Book", href: `/dashboard/book/${c.person.slug}`, primary: true, icon: <CalendarCheck className="size-4" /> },
            ]
          : []
      }
      blockedLinks={
        slug
          ? [
              { label: "Book a Visit", href: `/dashboard/book/${slug}`, icon: <CalendarCheck className="size-4" /> },
              { label: "Ask for a Quotation", href: `/dashboard/quote/${slug}`, icon: <FileText className="size-4" /> },
            ]
          : undefined
      }
      empty={
        <>
          <p className="text-[16px] font-bold text-ink">Choose a conversation</p>
          <Link href="/vendors" className="inline-flex items-center gap-1.5 text-[14px] font-bold text-primary hover:underline">
            <Search className="size-4" /> Find a professional to message
          </Link>
        </>
      }
    />
  );
}
