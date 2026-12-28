"use client";

import { useSearchParams } from "next/navigation";
import { ClipboardList } from "lucide-react";
import { ChatBox } from "@/components/chat-box";
import type { OpenChat } from "@/lib/chat";

/** Opened from a booking (?booking=1042) or a quote request (?quote=221), it starts the chat with that customer. */
export function VendorChat() {
  const params = useSearchParams();
  const booking = Number(params.get("booking"));
  const quote = Number(params.get("quote"));
  const open: OpenChat | null = booking > 0 ? { booking } : quote > 0 ? { quote } : null;
  return (
    <ChatBox
      open={open}
      hint="Agree the price here, then record it on the booking."
      links={(c) => (c.booking ? [{ label: "Booking", href: `/vendor/requests/${c.booking.number}`, primary: true, icon: <ClipboardList className="size-4" /> }] : [])}
      empty={<p className="text-[16px] font-bold text-ink">Choose a conversation</p>}
    />
  );
}
