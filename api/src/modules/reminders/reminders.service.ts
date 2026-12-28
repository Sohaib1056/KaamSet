import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import type { Prisma } from '../../generated/prisma/client.js';
import { shortName } from '../../common/names.js';
import { PrismaService } from '../../database/prisma.service.js';
import { visitLabel } from '../bookings/visit-slots.js';
import { NotificationsService } from '../notifications/notifications.service.js';

const HOUR = 3600 * 1000;
/** A request still unanswered after this long gets one reminder to the vendor. */
export const NUDGE_AFTER_MS = 2 * HOUR;
/** Both sides are reminded of a confirmed visit once, within this long before it. */
export const REMIND_BEFORE_MS = 24 * HOUR;
/** Bookings handled per run, so one run stays short. */
const BATCH = 200;

const include = {
  customer: { select: { name: true } },
  vendor: { select: { user: { select: { name: true } } } },
  service: { select: { title: true } },
  area: { select: { name: true } },
} satisfies Prisma.BookingInclude;

/**
 * Background reminders, every 10 minutes. Each one goes out once: a row is claimed by setting
 * its timestamp only where it is still empty, so a run that overlaps another sends nothing twice.
 * One API instance runs them; with several instances this needs a lock (@nestjs/locks).
 */
@Injectable()
export class RemindersService {
  private readonly logger = new Logger(RemindersService.name);

  constructor(
    private readonly db: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  @Cron(CronExpression.EVERY_10_MINUTES, { name: 'booking-reminders', waitForCompletion: true })
  /** `only` limits a run to some bookings; tests pass it because they share the database. */
  async run(now = new Date(), only: Prisma.BookingWhereInput = {}) {
    const steps: [string, (now: Date) => Promise<void>][] = [
      ['close unanswered requests', (t) => this.closeUnanswered(t, only)],
      ['nudge vendors', (t) => this.nudgeVendors(t, only)],
      ['remind visits', (t) => this.remindVisits(t, only)],
      ['turn paused vendors back on', (t) => this.backToWork(t)],
    ];
    // One failing step does not stop the others.
    for (const [name, step] of steps) {
      try {
        await step(now);
      } catch (e) {
        this.logger.error(`Could not ${name}`, e instanceof Error ? e.stack : String(e));
      }
    }
  }

  /** Vendors who paused new work until a set time take bookings again once it passes. */
  async backToWork(now: Date) {
    const due = await this.db.vendorProfile.findMany({ where: { takingWork: false, backToWorkAt: { lte: now } }, select: { userId: true }, take: BATCH });
    if (!due.length) return;
    const ids = due.map((v) => v.userId);
    await this.db.vendorProfile.updateMany({ where: { userId: { in: ids }, takingWork: false }, data: { takingWork: true, backToWorkAt: null } });
    await this.notifications.notify(ids, {
      kind: 'booking',
      title: 'You are taking new work again',
      text: 'Your pause ended, so customers can book you again. Turn it off in Settings if you need more time.',
      link: '/vendor/settings',
    });
  }

  /** A request nobody answered before the visit time is closed, so the customer can book someone else. */
  async closeUnanswered(now: Date, only: Prisma.BookingWhereInput = {}) {
    const rows = await this.db.booking.findMany({ where: { ...only, status: 'requested', visitStart: { lte: now } }, include, take: BATCH });
    for (const b of rows) {
      const closed = await this.db.$transaction(async (tx) => {
        const moved = await tx.booking.updateMany({
          where: { id: b.id, status: 'requested' },
          data: { status: 'cancelled', cancelReason: 'The professional did not reply before the visit time.' },
        });
        if (moved.count) await tx.bookingEvent.create({ data: { bookingId: b.id, text: 'Closed: the professional did not reply in time.' } });
        return moved.count > 0;
      });
      if (!closed) continue;
      const when = visitLabel(b.visitStart);
      await this.notifications.notify(b.customerId, {
        kind: 'booking',
        title: 'Request closed',
        text: `${b.vendor.user.name} did not reply in time for ${when}. Book another professional.`,
        link: `/dashboard/bookings/${b.number}`,
      });
      await this.notifications.notify(b.vendorId, {
        kind: 'booking',
        title: 'Request closed',
        text: `You did not reply to ${shortName(b.customer.name)}'s request for ${when}, so it was closed.`,
        link: `/vendor/requests/${b.number}`,
      });
    }
  }

  /** One reminder to answer a request that has waited a while. */
  async nudgeVendors(now: Date, only: Prisma.BookingWhereInput = {}) {
    const rows = await this.db.booking.findMany({
      where: { ...only, status: 'requested', nudgedAt: null, createdAt: { lte: new Date(now.getTime() - NUDGE_AFTER_MS) }, visitStart: { gt: now } },
      include,
      take: BATCH,
    });
    for (const b of await this.claim(rows, 'nudgedAt', now)) {
      await this.notifications.notify(b.vendorId, {
        kind: 'booking',
        title: 'A customer is waiting',
        text: `${shortName(b.customer.name)} is waiting for your reply about ${b.service.title} on ${visitLabel(b.visitStart)}.`,
        link: `/vendor/requests/${b.number}`,
      });
    }
  }

  /** Both sides hear about a confirmed visit once, in the day before it. */
  async remindVisits(now: Date, only: Prisma.BookingWhereInput = {}) {
    const rows = await this.db.booking.findMany({
      where: { ...only, status: 'confirmed', remindedAt: null, visitStart: { gt: now, lte: new Date(now.getTime() + REMIND_BEFORE_MS) } },
      include,
      take: BATCH,
    });
    for (const b of await this.claim(rows, 'remindedAt', now)) {
      const when = visitLabel(b.visitStart);
      await this.notifications.notify(b.customerId, {
        kind: 'booking',
        title: 'Visit reminder',
        text: `${b.vendor.user.name} is coming on ${when} for ${b.service.title}.`,
        link: `/dashboard/bookings/${b.number}`,
      });
      await this.notifications.notify(b.vendorId, {
        kind: 'booking',
        title: 'Visit reminder',
        text: `${b.service.title} for ${shortName(b.customer.name)} in ${b.area.name} on ${when}.`,
        link: `/vendor/requests/${b.number}`,
      });
    }
  }

  /** Sets the timestamp where it is still empty and keeps only the rows this run claimed. */
  private async claim<T extends { id: string }>(rows: T[], field: 'nudgedAt' | 'remindedAt', now: Date) {
    if (!rows.length) return [];
    const claimed = await this.db.booking.updateManyAndReturn({
      where: { id: { in: rows.map((r) => r.id) }, [field]: null },
      data: { [field]: now },
      select: { id: true },
    });
    const ids = new Set(claimed.map((c) => c.id));
    return rows.filter((r) => ids.has(r.id));
  }
}
