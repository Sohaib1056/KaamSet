import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma, ReviewState } from '../../generated/prisma/client.js';
import { PrismaService } from '../../database/prisma.service.js';
import type { AuthUser } from '../auth/auth.types.js';
import { AuditService } from '../audit/audit.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import type { HideDto } from './dto/review-admin.schema.js';
import { refreshRating } from './rating.js';

const stateLabel = { live: 'Live', reported: 'Reported', hidden: 'Hidden' } as const;

/** Admin: reported reviews. Hide only what breaks the rules, never a fair low rating. */
@Injectable()
export class ReviewsAdminService {
  constructor(
    private readonly db: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  async list() {
    const rows = await this.db.review.findMany({
      orderBy: { createdAt: 'desc' },
      take: 500,
      select: {
        id: true,
        rating: true,
        text: true,
        state: true,
        reportReason: true,
        hideReason: true,
        createdAt: true,
        vendorId: true,
        customer: { select: { name: true } },
        vendor: { select: { businessName: true, user: { select: { name: true } } } },
        booking: { select: { number: true } },
      },
    });
    return rows.map((r) => ({
      id: r.id,
      customer: r.customer.name,
      vendor: r.vendor.businessName || r.vendor.user.name,
      vendorId: r.vendorId,
      jobId: `J-${r.booking.number}`,
      job: r.booking.number,
      rating: r.rating,
      date: r.createdAt,
      text: r.text,
      state: stateLabel[r.state],
      flag: r.state === 'reported' ? `Reported by the vendor: ${r.reportReason ?? 'no reason given'}` : null,
      hiddenReason: r.hideReason,
    }));
  }

  async hide(admin: AuthUser, id: string, dto: HideDto) {
    const reason = dto.note ? `${dto.reason}: ${dto.note}` : dto.reason;
    const r = await this.move(admin, id, ['live', 'reported'], { state: 'hidden', hideReason: reason, hiddenById: admin.id }, 'review.hide', reason);
    await this.notifications.notify(r.customerId, {
      kind: 'review',
      title: 'Your review was hidden',
      text: `Our team hid your review because: ${dto.reason}.`,
      link: `/dashboard/bookings/${r.booking.number}#review`,
    });
  }

  /** The report did not break the rules: the review stays, and the vendor is told. */
  async keep(admin: AuthUser, id: string) {
    const r = await this.move(admin, id, ['reported'], { state: 'live', reportReason: null }, 'review.keep');
    await this.notifications.notify(r.vendorId, {
      kind: 'review',
      title: 'Review stays up',
      text: 'We checked the review you reported. It follows our rules, so it stays on your profile.',
      link: '/vendor/reviews',
    });
  }

  async show(admin: AuthUser, id: string) {
    await this.move(admin, id, ['hidden'], { state: 'live', hideReason: null, hiddenById: null, reportReason: null }, 'review.show');
  }

  private async move(admin: AuthUser, id: string, from: ReviewState[], data: Prisma.ReviewUncheckedUpdateManyInput, action: string, reason?: string) {
    const r = await this.db.review.findUnique({ where: { id }, select: { id: true, state: true, vendorId: true, customerId: true, booking: { select: { number: true } } } });
    if (!r) throw new NotFoundException('Review not found.');
    await this.db.$transaction(async (tx) => {
      const moved = await tx.review.updateMany({ where: { id, state: { in: from } }, data });
      if (!moved.count) throw new ConflictException('This review just changed. Refresh to see it.');
      await refreshRating(tx, r.vendorId);
      await this.audit.record(admin, { action, targetType: 'review', targetId: id, reason }, tx);
    });
    return r;
  }
}
