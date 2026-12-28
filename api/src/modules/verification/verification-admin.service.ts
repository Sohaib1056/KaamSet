import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import type { AdminReasonDto } from '../../common/schemas-admin.js';
import type { AuthUser } from '../auth/auth.types.js';
import { AuditService } from '../audit/audit.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { LEVELS } from './verification.service.js';

const levelName = (level: number) => LEVELS.find((l) => l.level === level)?.title ?? `Level ${level}`;

/** Admin: documents vendors sent for each check. Approving adds the badge; rejecting sends the vendor a note. */
@Injectable()
export class VerificationAdminService {
  constructor(
    private readonly db: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  async queue() {
    const rows = await this.db.verificationRequest.findMany({
      where: { status: 'submitted' },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        level: true,
        vendorNote: true,
        createdAt: true,
        vendor: { select: { userId: true, businessName: true, user: { select: { name: true, phone: true } } } },
        files: { select: { id: true, label: true } },
      },
    });
    return rows.map((r) => ({
      id: r.id,
      vendorId: r.vendor.userId,
      vendor: r.vendor.user.name,
      business: r.vendor.businessName || r.vendor.user.name,
      phone: r.vendor.user.phone ?? '',
      level: r.level,
      levelName: levelName(r.level),
      files: r.files,
      /** What the vendor typed, e.g. two customer references. */
      note: r.vendorNote,
      submitted: r.createdAt,
    }));
  }

  /** The private document's key, for streaming it to an admin only. */
  async fileKey(fileId: string) {
    const file = await this.db.verificationFile.findUnique({ where: { id: fileId }, select: { fileKey: true } });
    if (!file) throw new NotFoundException('File not found.');
    return file.fileKey;
  }

  async approve(admin: AuthUser, id: string) {
    const r = await this.open(id);
    await this.db.$transaction(async (tx) => {
      const moved = await tx.verificationRequest.updateMany({ where: { id, status: 'submitted' }, data: { status: 'approved', checkedById: admin.id, checkedAt: new Date() } });
      if (!moved.count) throw new ConflictException('Someone already checked this.');
      await tx.vendorBadge.upsert({ where: { vendorId_level: { vendorId: r.vendorId, level: r.level } }, create: { vendorId: r.vendorId, level: r.level }, update: {} });
      await this.audit.record(admin, { action: 'verification.approve', targetType: 'verification', targetId: id, data: { level: r.level } }, tx);
    });
    await this.notifications.notify(r.vendorId, {
      kind: 'check',
      title: 'Check approved',
      text: `${levelName(r.level)} is checked. The badge now shows on your profile.`,
      link: '/vendor/verification',
    });
  }

  async reject(admin: AuthUser, id: string, dto: AdminReasonDto) {
    const r = await this.open(id);
    await this.db.$transaction(async (tx) => {
      const moved = await tx.verificationRequest.updateMany({
        where: { id, status: 'submitted' },
        data: { status: 'rejected', adminNote: dto.reason, checkedById: admin.id, checkedAt: new Date() },
      });
      if (!moved.count) throw new ConflictException('Someone already checked this.');
      await this.audit.record(admin, { action: 'verification.reject', targetType: 'verification', targetId: id, reason: dto.reason }, tx);
    });
    await this.notifications.notify(r.vendorId, {
      kind: 'check',
      title: 'Check needs new documents',
      text: `${levelName(r.level)}: ${dto.reason}`,
      link: '/vendor/verification',
    });
  }

  private async open(id: string) {
    const r = await this.db.verificationRequest.findUnique({ where: { id }, select: { vendorId: true, level: true, status: true } });
    if (!r) throw new NotFoundException('Request not found.');
    if (r.status !== 'submitted') throw new ConflictException('Someone already checked this.');
    return r;
  }
}
