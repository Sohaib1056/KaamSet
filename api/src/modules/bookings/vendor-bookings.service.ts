import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { BookingStatus, Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../database/prisma.service.js';
import type { AuthUser } from '../auth/auth.types.js';
import { AvailabilityService } from './availability.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { ACCEPTED_EVENT, bookingInclude, vendorView, type BookingRow } from './booking-view.js';
import { visitLabel } from './visit-slots.js';
import type { ReasonDto } from '../../common/schemas.js';
import type { CashDto, PriceDto } from './dto/booking.schema.js';

type Move = {
  from: BookingStatus[];
  data: Prisma.BookingUncheckedUpdateManyInput;
  event: string;
  wrongState: string;
  /** More writes in the same transaction, e.g. the cash record. */
  also?: (tx: Prisma.TransactionClient, b: BookingRow) => Promise<unknown>;
  /** What the customer is told, if anything. */
  notice?: (b: BookingRow, vendor: string) => { title: string; text: string };
};

/** "PKR 1,200". */
const pkr = (n: number) => `PKR ${n.toLocaleString('en-US')}`;

/** Postgres refused a second visit at the same time (the bookings_no_overlap guard). */
const isOverlap = (e: unknown) => /bookings_no_overlap|23P01/.test(`${String(e)} ${String((e as { cause?: unknown } | null)?.cause)}`);

/** A vendor's booking requests and jobs: accept or decline, start, record the price, finish. */
@Injectable()
export class VendorBookingsService {
  constructor(
    private readonly db: PrismaService,
    private readonly availability: AvailabilityService,
    private readonly notifications: NotificationsService,
  ) {}

  async list(user: AuthUser) {
    const [profile, rows] = await Promise.all([
      this.db.vendorProfile.findUnique({ where: { userId: user.id }, select: { userId: true, plan: true } }),
      this.db.booking.findMany({ where: { vendorId: user.id }, include: bookingInclude, orderBy: { visitStart: 'desc' } }),
    ]);
    return {
      bookings: rows.map(vendorView),
      monthly: profile ? await this.availability.monthlyRequests(profile) : { used: 0, limit: null },
    };
  }

  async get(user: AuthUser, number: number) {
    return vendorView(await this.find(user, number));
  }

  accept(user: AuthUser, number: number) {
    return this.move(user, number, {
      from: ['requested'],
      data: { status: 'confirmed', answeredAt: new Date() },
      event: ACCEPTED_EVENT,
      wrongState: 'Only new requests can be accepted.',
      notice: (b, vendor) => ({ title: 'Booking accepted', text: `${vendor} will come on ${visitLabel(b.visitStart)} for ${b.service.title}.` }),
    }).catch((e: unknown) => {
      if (isOverlap(e)) throw new ConflictException('You already have a confirmed visit at this time. Decline this one, or ask the customer for another time in chat.');
      throw e;
    });
  }

  decline(user: AuthUser, number: number, dto: ReasonDto) {
    return this.move(user, number, {
      from: ['requested'],
      data: { status: 'cancelled', cancelReason: dto.reason, cancelledById: user.id, answeredAt: new Date() },
      event: `Declined by the professional: ${dto.reason}`,
      wrongState: 'Only new requests can be declined. Cancel a confirmed visit instead.',
      notice: (b, vendor) => ({ title: 'Booking declined', text: `${vendor} cannot come on ${visitLabel(b.visitStart)}: ${dto.reason}. Choose another time or professional.` }),
    });
  }

  start(user: AuthUser, number: number) {
    return this.move(user, number, { from: ['confirmed'], data: { status: 'in_progress' }, event: 'Work started.', wrongState: 'Accept the booking before starting the work.' });
  }

  /** Finishes the job and records the cash the customer paid (KaamSet never holds money). */
  complete(user: AuthUser, number: number, dto: CashDto) {
    return this.move(user, number, {
      from: ['in_progress'],
      data: { status: 'completed' },
      event: `Work done. Cash received: ${pkr(dto.cash)}.`,
      wrongState: 'Start the work before marking it done.',
      also: async (tx, b) => {
        await tx.cashRecord.create({ data: { bookingId: b.id, vendorId: user.id, amount: dto.cash, materialCost: dto.material ?? null, state: 'recorded', recordedAt: new Date() } });
        await tx.vendorProfile.update({ where: { userId: user.id }, data: { jobsDone: { increment: 1 } } });
      },
      notice: (b, vendor) => ({ title: 'Job done', text: `${vendor} marked ${b.service.title} as done and noted ${pkr(dto.cash)} in cash. How did it go? Leave a review.` }),
    });
  }

  /** Corrects the cash noted on a finished job. */
  async cash(user: AuthUser, number: number, dto: CashDto) {
    const booking = await this.find(user, number);
    if (booking.status !== 'completed' || !booking.cashRecord) throw new ConflictException('Cash can be changed only on a finished job.');
    if (booking.cashRecord.state === 'disputed') throw new ConflictException('Our team is checking this payment. You cannot change it now.');
    await this.db.$transaction([
      this.db.cashRecord.update({ where: { bookingId: booking.id }, data: { amount: dto.cash, materialCost: dto.material ?? null, state: 'recorded', recordedAt: new Date() } }),
      this.db.bookingEvent.create({ data: { bookingId: booking.id, text: `Cash corrected to ${pkr(dto.cash)}.`, byId: user.id } }),
    ]);
    return this.get(user, number);
  }

  cancel(user: AuthUser, number: number, dto: ReasonDto) {
    return this.move(user, number, {
      from: ['confirmed'],
      data: { status: 'cancelled', cancelReason: dto.reason, cancelledById: user.id },
      event: `Cancelled by the professional: ${dto.reason}`,
      wrongState: 'Only confirmed visits can be cancelled. Decline a new request instead.',
      notice: (b, vendor) => ({ title: 'Visit cancelled', text: `${vendor} cancelled the visit on ${visitLabel(b.visitStart)}: ${dto.reason}` }),
    });
  }

  /** The price agreed with the customer after seeing the work, recorded for both sides. */
  price(user: AuthUser, number: number, dto: PriceDto) {
    return this.move(user, number, {
      from: ['confirmed', 'in_progress'],
      data: { agreedPrice: dto.amount },
      event: `Price agreed: ${pkr(dto.amount)}.`,
      wrongState: 'The price can be set while the job is confirmed or under way.',
      notice: (b, vendor) => ({ title: 'Price recorded', text: `${vendor} recorded ${pkr(dto.amount)} for ${b.service.title}.` }),
    });
  }

  /** Changes the status only if nobody changed it first, and notes it on the timeline. */
  private async move(user: AuthUser, number: number, m: Move) {
    const booking = await this.find(user, number);
    if (!m.from.includes(booking.status)) throw new ConflictException(m.wrongState);
    await this.db.$transaction(async (tx) => {
      const moved = await tx.booking.updateMany({ where: { id: booking.id, status: { in: m.from } }, data: m.data });
      if (!moved.count) throw new ConflictException('This booking just changed. Refresh to see it.');
      await tx.bookingEvent.create({ data: { bookingId: booking.id, text: m.event, byId: user.id } });
      await m.also?.(tx, booking);
    });
    if (m.data.answeredAt) await this.updateReplyTime(user.id);
    if (m.notice) {
      const notice = m.notice(booking, booking.vendor.user.name);
      await this.notifications.notify(booking.customerId, { kind: 'booking', ...notice, link: `/dashboard/bookings/${booking.number}` });
    }
    return this.get(user, number);
  }

  /** Average minutes to answer the last 30 requests, shown on the profile and in Analytics. */
  private async updateReplyTime(vendorId: string) {
    const rows = await this.db.$queryRaw<{ minutes: number | null }[]>`
      SELECT round(avg(extract(epoch FROM answered_at - created_at) / 60))::int AS minutes
      FROM (SELECT answered_at, created_at FROM bookings WHERE vendor_id = ${vendorId}::uuid AND answered_at IS NOT NULL ORDER BY answered_at DESC LIMIT 30) last`;
    await this.db.vendorProfile.update({ where: { userId: vendorId }, data: { replyMinutes: rows[0]?.minutes ?? null } });
  }

  private async find(user: AuthUser, number: number) {
    const booking = await this.db.booking.findFirst({ where: { number, vendorId: user.id }, include: bookingInclude });
    if (!booking) throw new NotFoundException('Booking not found.');
    return booking;
  }
}
