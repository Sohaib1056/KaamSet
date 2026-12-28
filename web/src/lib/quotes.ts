/** Quote requests as the API returns them: a rough price range before booking, never a fixed price. */

export type QuoteState = "new" | "replied" | "declined";

type QuoteBase = {
  /** The public number: 221 is shown as Q-221. */
  id: number;
  ref: string;
  state: QuoteState;
  service: { id: string; title: string } | null;
  area: string;
  whenNeeded: string;
  details: string;
  photos: string[];
  reply: { from: number; to: number; message: string; needsVisit: boolean; at: string } | null;
  declineReason: string | null;
  createdAt: string;
};

/** GET /quotes. */
export type CustomerQuote = QuoteBase & { vendor: { id: string; name: string; trade: string; photo: string | null } };

/** GET /vendor/quotes: the customer's short name only. */
export type VendorQuote = QuoteBase & { customer: string };

export const quoteStateLabel: Record<QuoteState, string> = { new: "Waiting for reply", replied: "Replied", declined: "Declined" };
