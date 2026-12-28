import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../database/prisma.service.js';
import { bookingStatusLabel } from '../../common/labels.js';
import type { AdminReasonDto } from '../../common/schemas-admin.js';
import type { AuthUser } from '../auth/auth.types.js';
import { AuditService } from '../audit/audit.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import type { RemindDto } from './dto/booking-admin.schema.js';
import { visitLabel } from './visit-slots.js';

const include = {
  customer: { select: { name: true } },
  vendor: { select: { businessName: true, user: { select: { name: true } } } },
  service: { select: { title: true, category: { select: { name: true } } } },
  area: { select: { name: true } },
  cashRecord: { select: { amount: true, state: true } },
  complaints: { where: { state: { not: 'resolved' } }, select: { number: true }, take: 1 },
  events: { orderBy: { createdAt: 'asc' }, select: { text: true, createdAt: true } },
} satisfies Prisma.BookingInclude;

const view = (b: Prisma.BookingGetPayload<{ include: typeof include }>) => ({
  id: `J-${b.number}`,
  number: b.number,
  service: b.service.title,
  category: b.service.category.name,
  customer: b.customer.name,
  customerId: b.customerId,
  vendor: b.vendor.businessName || b.vendor.user.name,
  vendorId: b.vendorId,
  area: b.area.name,
  when: b.visitStart,
  status: bookingStatusLabel[b.status],
  price: b.cashRecord?.amount ?? b.agreedPrice,
  cash: b.status === 'completed' ? b.cashRecord?.state === 'recorded' : null,
  note: b.cancelReason,
  complaint: b.complaints[0] ? `R-${b.complaints[0].number}` : null,
  events: b.events.map((e) => ({ time: e.createdAt, text: e.text })),
});

/** Admin: every booking. Step in when something is stuck. */
@Injectable()
export class BookingsAdminService {
  constructor(
    private readonly db: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  async list() {
    const rows = await this.db.booking.findMany({ include, orderBy: { createdAt: 'desc' }, take: 500 });
    return rows.map(view);
  }

  async cancel(admin: AuthUser, number: number, dto: AdminReasonDto) {
    const b = await this.find(number);
    await this.db.$transaction(async (tx) => {
      const moved = await tx.booking.updateMany({
        where: { id: b.id, status: { in: ['requested', 'confirmed', 'in_progress'] } },
        data: { status: 'cancelled', cancelReason: `Cancelled by KaamSet: ${dto.reason}`, cancelledById: admin.id },
      });
      if (!moved.count) throw new ConflictException('Only open bookings can be cancelled.');
      await tx.bookingEvent.create({ data: { bookingId: b.id, text: `KaamSet team cancelled the booking: ${dto.reason}.`, byId: admin.id } });
      await this.audit.record(admin, { action: 'booking.cancel', targetType: 'booking', targetId: b.id, reason: dto.reason }, tx);
    });
    const text = `Booking J-${number} (${b.service.title}, ${visitLabel(b.visitStart)}) was cancelled by KaamSet: ${dto.reason}.`;
    await this.notifications.notify(b.customerId, { kind: 'booking', title: 'Booking cancelled by KaamSet', text, link: `/dashboard/bookings/${number}` });
    await this.notifications.notify(b.vendorId, { kind: 'booking', title: 'Booking cancelled by KaamSet', text, link: `/vendor/requests/${number}` });
    return view(await this.find(number));
  }

  /** A bell reminder to the vendor: reply to a waiting request, or note the cash for a finished job. */
  async remind(admin: AuthUser, number: number, dto: RemindDto) {
    const b = await this.find(number);
    if (dto.about === 'reply' && b.status !== 'requested') throw new ConflictException('This request was already answered.');
    if (dto.about === 'cash' && (b.status !== 'completed' || b.cashRecord?.state === 'recorded')) throw new ConflictException('This job does not need a cash record.');
    const text = dto.about === 'reply' ? 'KaamSet sent the vendor a reminder to reply.' : 'KaamSet asked the vendor to note the cash.';
    await this.db.$transaction([
      this.db.bookingEvent.create({ data: { bookingId: b.id, text, byId: admin.id } }),
      this.db.auditLog.create({ data: { adminId: admin.id, action: `booking.remind_${dto.about}`, targetType: 'booking', targetId: b.id } }),
    ]);
    await this.notifications.notify(b.vendorId, {
      kind: 'alert',
      title: dto.about === 'reply' ? 'A customer is waiting' : 'Note the cash for a job',
      text: dto.about === 'reply' ? `Please answer the request J-${number} for ${b.service.title}.` : `Please note the cash you received for J-${number}.`,
      link: `/vendor/requests/${number}`,
    });
    return view(await this.find(number));
  }

  private async find(number: number) {
    const b = await this.db.booking.findUnique({ where: { number }, include });
    if (!b) throw new NotFoundException('Booking not found.');
    return b;
  }
}
