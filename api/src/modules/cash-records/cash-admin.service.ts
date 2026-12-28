import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import type { AuthUser } from '../auth/auth.types.js';
import { AuditService } from '../audit/audit.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';

const stateLabel = { recorded: 'Recorded', missing: 'Missing', disputed: 'Disputed' } as const;

/** Admin: the cash customers paid vendors, as vendors noted it when finishing each job. */
@Injectable()
export class CashAdminService {
  constructor(
    private readonly db: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  /** Finished jobs, newest first: with their cash record, or flagged when the cash is missing. */
  async list() {
    const rows = await this.db.booking.findMany({
      where: { status: 'completed' },
      orderBy: { updatedAt: 'desc' },
      take: 300,
      select: {
        number: true,
        updatedAt: true,
        vendorId: true,
        vendor: { select: { user: { select: { name: true } } } },
        customer: { select: { name: true } },
        service: { select: { title: true } },
        cashRecord: { select: { amount: true, state: true, recordedAt: true } },
        complaints: { where: { state: { not: 'resolved' } }, select: { number: true }, take: 1 },
      },
    });
    return rows.map((b) => {
      const state = b.cashRecord?.state ?? 'missing';
      return {
        jobId: `J-${b.number}`,
        job: b.number,
        date: b.cashRecord?.recordedAt ?? b.updatedAt,
        vendor: b.vendor.user.name,
        vendorId: b.vendorId,
        customer: b.customer.name,
        service: b.service.title,
        amount: b.cashRecord?.amount ?? null,
        state: stateLabel[state],
        complaint: b.complaints[0]?.number ?? null,
        note:
          state === 'disputed'
            ? 'The customer reported the amount.'
            : state === 'missing'
              ? 'Job is done but no cash was noted.'
              : null,
      };
    });
  }

  /** Asks the vendor (bell notice) to note the cash for a finished job. */
  async remind(admin: AuthUser, number: number) {
    const b = await this.db.booking.findUnique({ where: { number }, select: { id: true, status: true, vendorId: true, cashRecord: { select: { state: true } } } });
    if (!b) throw new NotFoundException('Booking not found.');
    if (b.status !== 'completed' || b.cashRecord?.state === 'recorded') throw new ConflictException('This job does not need a cash record.');
    await this.notifications.notify(b.vendorId, {
      kind: 'alert',
      title: 'Note the cash for a job',
      text: `Please note the cash you received for J-${number}. It keeps your earnings right.`,
      link: `/vendor/requests/${number}`,
    });
    await this.audit.record(admin, { action: 'cash.remind', targetType: 'booking', targetId: b.id });
  }
}
