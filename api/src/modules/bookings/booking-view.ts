import type { Prisma } from '../../generated/prisma/client.js';
import { shortName } from '../../common/names.js';

/** Timeline text when a vendor accepts; Analytics counts accepted requests by it. */
export const ACCEPTED_EVENT = 'Accepted. The visit is confirmed.';

export const bookingInclude = {
  customer: { select: { name: true, phone: true } },
  vendor: { select: { slug: true, trade: true, photoKey: true, whatsapp: true, user: { select: { name: true, phone: true } } } },
  service: { select: { slug: true, title: true } },
  area: { select: { name: true } },
  review: { select: { rating: true, text: true, vendorReply: true, state: true } },
  cashRecord: { select: { amount: true, materialCost: true, state: true } },
  complaints: { orderBy: { createdAt: 'desc' }, select: { number: true, raisedById: true, reason: true, state: true, outcome: true, createdAt: true } },
  events: { orderBy: { createdAt: 'asc' }, select: { text: true, createdAt: true } },
} satisfies Prisma.BookingInclude;

export type BookingRow = Prisma.BookingGetPayload<{ include: typeof bookingInclude }>;

/** Phone numbers and the full address are shared once the vendor accepts. */
const accepted = (b: BookingRow) => b.status === 'confirmed' || b.status === 'in_progress' || b.status === 'completed';

/** The visit's pin on the map, or null when the customer did not set one. */
const pinOf = (b: BookingRow) => (b.pinLat != null && b.pinLng != null ? { lat: b.pinLat, lng: b.pinLng } : null);

function common(b: BookingRow) {
  return {
    id: b.number,
    ref: `J-${b.number}`,
    status: b.status,
    service: { id: b.service.slug, title: b.service.title },
    visitStart: b.visitStart,
    visitEnd: b.visitEnd,
    area: b.area.name,
    details: b.details,
    agreedPrice: b.agreedPrice,
    cancelReason: b.cancelReason,
    review: b.review && b.review.state !== 'hidden' ? { rating: b.review.rating, text: b.review.text, reply: b.review.vendorReply } : null,
    createdAt: b.createdAt,
    events: b.events.map((e) => ({ at: e.createdAt, text: e.text })),
  };
}

/** The latest problem this person reported about the booking. */
function problem(b: BookingRow, userId: string) {
  const c = b.complaints.find((x) => x.raisedById === userId);
  return c ? { ref: `R-${c.number}`, reason: c.reason, state: c.state, outcome: c.outcome, createdAt: c.createdAt } : null;
}

/** A booking as the customer who made it sees it. */
export function customerView(b: BookingRow, photoUrl: (key: string | null) => string | null) {
  return {
    ...common(b),
    address: b.address,
    location: pinOf(b),
    cashPaid: b.cashRecord?.amount ?? null,
    canReview: b.status === 'completed' && !b.review,
    problem: problem(b, b.customerId),
    cancelledBy: b.cancelledById ? (b.cancelledById === b.customerId ? 'customer' : 'vendor') : null,
    vendor: {
      id: b.vendor.slug,
      name: b.vendor.user.name,
      trade: b.vendor.trade,
      photo: photoUrl(b.vendor.photoKey),
      phone: accepted(b) ? b.vendor.user.phone : null,
      whatsapp: accepted(b) ? b.vendor.whatsapp : null,
    },
  };
}

/** A booking as the vendor sees it: the customer's address and phone only after accepting. */
export function vendorView(b: BookingRow) {
  return {
    ...common(b),
    address: accepted(b) ? b.address : null,
    location: accepted(b) ? pinOf(b) : null,
    cash: b.cashRecord?.amount != null ? { amount: b.cashRecord.amount, material: b.cashRecord.materialCost, state: b.cashRecord.state } : null,
    problem: problem(b, b.vendorId),
    cancelledBy: b.cancelledById ? (b.cancelledById === b.customerId ? 'customer' : 'vendor') : null,
    customer: {
      name: accepted(b) ? b.customer.name : shortName(b.customer.name),
      phone: accepted(b) ? b.customer.phone : null,
    },
  };
}
