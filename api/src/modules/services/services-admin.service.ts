import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import { planLabel } from '../../common/labels.js';
import { PhotoLinks } from '../../integrations/storage/photo-links.js';
import type { AuthUser } from '../auth/auth.types.js';
import { AuditService } from '../audit/audit.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import type { ServiceDecisionDto } from './dto/service-admin.schema.js';

/** Admin: every new or edited service is checked before it goes live. */
@Injectable()
export class ServicesAdminService {
  constructor(
    private readonly db: PrismaService,
    private readonly links: PhotoLinks,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  async queue() {
    const rows = await this.db.service.findMany({
      where: { status: 'under_review' },
      orderBy: { updatedAt: 'asc' },
      select: {
        id: true,
        title: true,
        description: true,
        includes: true,
        workPlaces: true,
        duration: true,
        priceLevel: true,
        imageKeys: true,
        reviewNote: true,
        createdAt: true,
        updatedAt: true,
        category: { select: { name: true } },
        vendor: { select: { userId: true, businessName: true, plan: true, user: { select: { name: true, phone: true } } } },
      },
    });
    return rows.map((s) => ({
      id: s.id,
      vendorId: s.vendor.userId,
      vendor: s.vendor.user.name,
      business: s.vendor.businessName || s.vendor.user.name,
      plan: planLabel[s.vendor.plan],
      title: s.title,
      category: s.category.name,
      description: s.description,
      includes: s.includes,
      workPlaces: s.workPlaces,
      duration: s.duration,
      priceLevel: s.priceLevel,
      phone: s.vendor.user.phone ?? '',
      /** An edit of a service that was checked before (it had been live, paused or sent back). */
      edited: s.updatedAt.getTime() - s.createdAt.getTime() > 60_000,
      /** The note our team sent last time, when this is a fix after changes were asked for. */
      lastNote: s.reviewNote,
      photos: s.imageKeys.map((k) => this.links.url(k)),
      submitted: s.updatedAt,
    }));
  }

  /** Approve puts it live; changes sends it back with a note for the vendor. */
  async decide(admin: AuthUser, id: string, dto: ServiceDecisionDto) {
    const s = await this.db.service.findUnique({ where: { id }, select: { title: true, vendorId: true, status: true } });
    if (!s) throw new NotFoundException('Service not found.');
    const live = dto.decision === 'approve';
    await this.db.$transaction(async (tx) => {
      const moved = await tx.service.updateMany({
        where: { id, status: 'under_review' },
        data: live ? { status: 'live', reviewNote: null } : { status: 'changes_needed', reviewNote: dto.note },
      });
      if (!moved.count) throw new ConflictException('Someone already checked this service.');
      await this.audit.record(admin, { action: live ? 'service.approve' : 'service.changes', targetType: 'service', targetId: id, reason: live ? null : dto.note }, tx);
    });
    await this.notifications.notify(s.vendorId, {
      kind: 'check',
      title: live ? 'Service is live' : 'Service needs changes',
      text: live ? `"${s.title}" is now live. Customers can find and book it.` : `"${s.title}": ${dto.note}`,
      link: '/vendor/services',
    });
  }
}
