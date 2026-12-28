import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../database/prisma.service.js';
import type { AuthUser } from '../auth/auth.types.js';

export type AuditEntry = {
  action: string; // "vendor.suspend", "review.hide"
  targetType: string;
  targetId: string;
  reason?: string | null;
  data?: Prisma.InputJsonValue;
};

/** Every admin change is written here, in the same transaction as the change when one is given. */
@Injectable()
export class AuditService {
  constructor(private readonly db: PrismaService) {}

  record(admin: AuthUser, entry: AuditEntry, tx: Prisma.TransactionClient = this.db) {
    return tx.auditLog.create({ data: { adminId: admin.id, ...entry, reason: entry.reason ?? null } });
  }

  async latest(take = 30) {
    const rows = await this.db.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take, include: { admin: { select: { name: true } } } });
    return rows.map((r) => ({ id: r.id, by: r.admin.name, action: r.action, target: `${r.targetType} ${r.targetId}`, reason: r.reason, at: r.createdAt }));
  }
}
