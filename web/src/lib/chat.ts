import type { BookingStatus } from "./bookings";

/** GET /chats: one per customer and vendor pair. */
export type Chat = {
  id: string;
  /** The other side: a vendor (with profile slug) for customers, a customer's short name for vendors. */
  person: { name: string; photo: string | null; sub: string; slug: string | null };
  booking: { number: number; ref: string; status: BookingStatus } | null;
  last: { text: string; mine: boolean; at: string } | null;
  unread: number;
  updatedAt: string;
};

export type ChatMessage = { id: string; text: string; mine: boolean; at: string; read: boolean };

/** GET /chats/:id/messages: newest page, oldest first. */
export type ChatPage = { more: boolean; messages: ChatMessage[] };

/** POST /chats: a customer names a vendor; a vendor names a booking or quote request. */
export type OpenChat = { vendor: string } | { booking: number } | { quote: number };
