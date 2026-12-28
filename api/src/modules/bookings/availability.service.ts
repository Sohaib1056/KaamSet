import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../database/prisma.service.js';
import { defaultVisitTimes } from '../vendors/visit-times.js';
import { publicVendor } from '../vendors/vendors.service.js';
import { BASIC_MONTHLY_REQUESTS, bookable, monthStart, nextDays, visitWindow } from './visit-slots.js';

type Db = Pick<PrismaService, 'booking'>;

export const scheduleSelect = {
  userId: true,
  plan: true,
  takingWork: true,
  workDays: true,
  opensAt: true,
  closesAt: true,
  visitTimes: true,
  visitHours: true,
} satisfies Prisma.VendorProfileSelect;

type Schedule = Prisma.VendorProfileGetPayload<{ select: typeof scheduleSelect }>;

/** The visit starts a vendor offers: their own choice, or back-to-back visits from opening time. */
export const visitTimesOf = (v: Schedule) =>
  v.visitTimes.length ? v.visitTimes : defaultVisitTimes(v.opensAt ?? '09:00', v.closesAt ?? '19:00', v.visitHours);

/** Visits already holding the vendor's time: confirmed or under way. */
export const busyStatuses = ['confirmed', 'in_progress'] as const;

/** When a vendor can visit, and whether they can take another booking request this month. */
@Injectable()
export class AvailabilityService {
  constructor(private readonly db: PrismaService) {}

  /** Booking requests received this month, and the limit (null on a paid plan). */
  async monthlyRequests(vendor: Pick<Schedule, 'userId' | 'plan'>, db: Db = this.db) {
    const used = await db.booking.count({ where: { vendorId: vendor.userId, createdAt: { gte: monthStart(new Date()) } } });
    return { used, limit: vendor.plan === 'basic' ? BASIC_MONTHLY_REQUESTS : null };
  }

  async fullyBooked(vendor: Pick<Schedule, 'userId' | 'plan'>, db: Db = this.db) {
    const { used, limit } = await this.monthlyRequests(vendor, db);
    return limit !== null && used >= limit;
  }

  /** GET /vendors/:slug/availability: the next two weeks of visit times, free or taken. */
  async forVendor(slug: string) {
    const vendor = await this.db.vendorProfile.findFirst({ where: { slug, ...publicVendor }, select: scheduleSelect });
    if (!vendor) throw new NotFoundException('This professional is not on KaamSet any more.');

    const now = new Date();
    const days = nextDays(now).filter((d) => vendor.workDays.includes(d.weekDay));
    const busy = await this.db.booking.findMany({
      where: { vendorId: vendor.userId, status: { in: [...busyStatuses] }, visitEnd: { gt: now } },
      select: { visitStart: true, visitEnd: true },
    });
    const times = visitTimesOf(vendor);

    return {
      takingWork: vendor.takingWork,
      fullyBooked: await this.fullyBooked(vendor),
      /** How long each visit takes, in hours. */
      visitHours: vendor.visitHours,
      days: days.map((d) => ({
        date: d.date,
        weekDay: d.weekDay,
        slots: times.map((time) => {
          const { start, end } = visitWindow(d.date, time, vendor.visitHours);
          const taken = busy.some((b) => b.visitStart < end && b.visitEnd > start);
          return { time, free: bookable(start, now) && !taken };
        }),
      })),
    };
  }
}
