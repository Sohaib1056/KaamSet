import { Injectable } from '@nestjs/common';
import { AuthenticationStorage, type SessionRecord, type SessionStore } from '@nestjs/authentication';
import type { Prisma, Session } from '../../generated/prisma/client.js';
import { PrismaService } from '../../database/prisma.service.js';

const toRecord = (row: Session): SessionRecord => ({
  id: row.id,
  userId: row.userId,
  createdAt: row.createdAt,
  expiresAt: row.expiresAt,
  lastActiveAt: row.lastActiveAt,
  ...(row.metadata ? { metadata: row.metadata as Record<string, unknown> } : {}),
});

/** Keeps cookie sessions in the `sessions` table, so sign-ins survive restarts and work across servers. */
@Injectable()
export class PrismaSessionStore implements SessionStore {
  constructor(
    private readonly db: PrismaService,
    storage: AuthenticationStorage,
  ) {
    storage.registerSource({ sessions: this });
  }

  async getSession(id: string) {
    const row = await this.db.session.findUnique({ where: { id } });
    return row ? toRecord(row) : undefined;
  }

  async createSession(record: SessionRecord) {
    await this.db.$transaction([
      // Keep the table small: drop sessions that have run out.
      this.db.session.deleteMany({ where: { expiresAt: { lte: record.createdAt } } }),
      this.db.session.create({
        data: {
          id: record.id,
          userId: record.userId,
          createdAt: record.createdAt,
          expiresAt: record.expiresAt,
          lastActiveAt: record.lastActiveAt,
          metadata: record.metadata as Prisma.InputJsonObject | undefined,
        },
      }),
    ]);
  }

  async touchSession(id: string, lastActiveAt: Date) {
    // One conditional write, so a signed-out session is never brought back.
    await this.db.session.updateMany({ where: { id, lastActiveAt: { lt: lastActiveAt } }, data: { lastActiveAt } });
  }

  async deleteSession(id: string) {
    const { count } = await this.db.session.deleteMany({ where: { id } });
    return count > 0;
  }

  async listUserSessions(userId: string) {
    const rows = await this.db.session.findMany({ where: { userId } });
    return rows.map(toRecord);
  }

  async deleteUserSessions(userId: string) {
    await this.db.session.deleteMany({ where: { userId } });
  }
}
