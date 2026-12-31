import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import type { AuthUser } from '../auth/auth.types.js';
import { RealtimeGateway } from '../realtime/realtime.gateway.js';
import { AlertEmailsService, type AlertNotice } from './alert-emails.service.js';

export type Notice = AlertNotice;

/** How many notices the bell shows. */
const BELL_SIZE = 30;

/** The bell: notices saved per user and pushed live to their open tabs, and emailed to those who want them. */
@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly db: PrismaService,
    private readonly realtime: RealtimeGateway,
    private readonly emails: AlertEmailsService,
  ) {}

  /**
   * Saves one notice for each user and pushes it live. Call it after the change it reports is saved:
   * it never throws, so a failed notice cannot undo or fail the change itself. The email goes in the
   * background, so a slow mail service does not slow the request.
   */
  async notify(userIds: string | string[], notice: Notice) {
    const ids = [...new Set(Array.isArray(userIds) ? userIds : [userIds])];
    if (!ids.length) return;
    try {
      await this.db.notification.createMany({ data: ids.map((userId) => ({ userId, ...notice, link: notice.link ?? null })) });
      for (const id of ids) this.realtime.toUser(id, 'notification:new', { link: notice.link ?? null });
      void this.emails.send(ids, notice);
    } catch (e) {
      this.logger.error(`Could not save the notice "${notice.title}"`, e instanceof Error ? e.stack : String(e));
    }
  }

  async list(user: AuthUser) {
    const [items, unread, unreadMessages, newRequests] = await Promise.all([
      this.db.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: 'desc' }, take: BELL_SIZE }),
      this.db.notification.count({ where: { userId: user.id, readAt: null } }),
      this.db.message.count({
        where: { readAt: null, senderId: { not: user.id }, conversation: { OR: [{ customerId: user.id }, { vendorId: user.id }] } },
      }),
      // A professional's booking requests still waiting for a yes or no, for the count on their Bookings tab.
      user.role === 'vendor' ? this.db.booking.count({ where: { vendorId: user.id, status: 'requested' } }) : 0,
    ]);
    return {
      unread,
      unreadMessages,
      newRequests,
      items: items.map((n) => ({ id: n.id, kind: n.kind, title: n.title, text: n.text, link: n.link, read: n.readAt !== null, createdAt: n.createdAt })),
    };
  }

  async read(user: AuthUser, id: string) {
    const done = await this.db.notification.updateMany({ where: { id, userId: user.id }, data: { readAt: new Date() } });
    if (!done.count) throw new NotFoundException('Notification not found.');
  }

  async readAll(user: AuthUser) {
    await this.db.notification.updateMany({ where: { userId: user.id, readAt: null }, data: { readAt: new Date() } });
  }
}
