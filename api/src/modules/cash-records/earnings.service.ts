import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import { shortName } from '../../common/names.js';
import type { AuthUser } from '../auth/auth.types.js';
import { pkDayStart, pkDaysAgo } from '../bookings/visit-slots.js';

/** How far back the earnings page looks: "This month" is the last 30 days. */
const EARNINGS_DAYS = 30;

/** Cash customers paid the vendor directly, as the vendor recorded it when finishing each job. */
@Injectable()
export class EarningsService {
  constructor(private readonly db: PrismaService) {}

  async list(user: AuthUser, now = new Date()) {
    const rows = await this.db.cashRecord.findMany({
      where: { vendorId: user.id, state: { not: 'missing' }, recordedAt: { gte: pkDayStart(now, EARNINGS_DAYS - 1) } },
      orderBy: { recordedAt: 'desc' },
      select: {
        amount: true,
        materialCost: true,
        state: true,
        recordedAt: true,
        booking: { select: { number: true, customer: { select: { name: true } }, service: { select: { title: true } } } },
      },
    });
    return rows.map((r) => ({
      job: r.booking.number,
      at: r.recordedAt!,
      daysAgo: pkDaysAgo(r.recordedAt!, now),
      customer: shortName(r.booking.customer.name),
      service: r.booking.service.title,
      amount: r.amount ?? 0,
      material: r.materialCost,
      disputed: r.state === 'disputed',
    }));
  }
}
