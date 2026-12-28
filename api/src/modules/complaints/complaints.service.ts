import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../database/prisma.service.js';
import type { AuthUser } from '../auth/auth.types.js';
import { customerReasons, disputeReasons, urgentReasons, vendorReasons, type ComplaintDto } from './dto/complaint.schema.js';

const complaintInclude = { booking: { select: { number: true, service: { select: { title: true } } } } } satisfies Prisma.ComplaintInclude;

const view = (c: Prisma.ComplaintGetPayload<{ include: typeof complaintInclude }>) => ({
  ref: `R-${c.number}`,
  booking: c.booking ? { number: c.booking.number, ref: `J-${c.booking.number}`, service: c.booking.service.title } : null,
  reason: c.reason,
  text: c.text,
  state: c.state,
  outcome: c.outcome,
  createdAt: c.createdAt,
});

/** Problems people report about their bookings. The KaamSet team decides them (admin portal). */
@Injectable()
export class ComplaintsService {
  constructor(private readonly db: PrismaService) {}

  async list(user: AuthUser) {
    const rows = await this.db.complaint.findMany({ where: { raisedById: user.id }, include: complaintInclude, orderBy: { createdAt: 'desc' } });
    return rows.map(view);
  }

  async create(user: AuthUser, dto: ComplaintDto) {
    const reasons: readonly string[] = user.role === 'vendor' ? vendorReasons : customerReasons;
    if (!reasons.includes(dto.reason)) throw new BadRequestException(['reason: Choose what went wrong.']);

    const booking = await this.db.booking.findFirst({
      where: { number: dto.booking, OR: [{ customerId: user.id }, { vendorId: user.id }] },
      select: { id: true, status: true, customerId: true, vendorId: true },
    });
    if (!booking) throw new NotFoundException('Booking not found.');
    if (booking.status === 'requested') throw new ConflictException('This request has not been accepted yet. Cancel it or message the other side instead.');

    const open = await this.db.complaint.findFirst({ where: { bookingId: booking.id, raisedById: user.id, state: { not: 'resolved' } }, select: { number: true } });
    if (open) throw new ConflictException(`You already reported this booking (R-${open.number}). Our team is looking at it.`);

    const created = await this.db.$transaction(async (tx) => {
      // The customer says the amount was wrong: the cash record waits for the team's decision.
      if (disputeReasons.includes(dto.reason)) await tx.cashRecord.updateMany({ where: { bookingId: booking.id, state: 'recorded' }, data: { state: 'disputed' } });
      return tx.complaint.create({
      data: {
        bookingId: booking.id,
        raisedById: user.id,
        againstId: user.id === booking.customerId ? booking.vendorId : booking.customerId,
        reason: dto.reason,
        text: dto.text,
        urgent: urgentReasons.includes(dto.reason),
      },
      include: complaintInclude,
      });
    });
    return view(created);
  }
}
