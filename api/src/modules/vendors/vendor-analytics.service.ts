import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import type { AuthUser } from '../auth/auth.types.js';
import { ACCEPTED_EVENT } from '../bookings/booking-view.js';
import { BASIC_MONTHLY_REQUESTS, monthStart, pkDay, pkDayStart } from '../bookings/visit-slots.js';
import type { ProfileViewDto } from './dto/analytics.schema.js';
import { publicVendor } from './vendors.service.js';

const DAY_MS = 24 * 3600 * 1000;

const sourceLabels: Record<string, string> = {
  search: 'Search results',
  category: 'Category pages',
  home: 'Home page',
  offer: 'Offers you sent',
  direct: 'Shared links and direct visits',
};

const dayLabel = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Karachi', day: 'numeric', month: 'short' });

const pct = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);

/** The vendor's own numbers: dashboard cards, Analytics, and the profile views that feed them. */
@Injectable()
export class VendorAnalyticsService {
  constructor(private readonly db: PrismaService) {}

  /** Notes one view of a live profile (and which service page, if any). */
  async recordView(slug: string, dto: ProfileViewDto) {
    const vendor = await this.db.vendorProfile.findFirst({ where: { slug, ...publicVendor }, select: { userId: true } });
    if (!vendor) throw new NotFoundException('This professional was not found.');
    const service = dto.service
      ? await this.db.service.findFirst({ where: { vendorId: vendor.userId, slug: dto.service }, select: { id: true } })
      : null;
    await this.db.profileView.create({ data: { vendorId: vendor.userId, source: dto.source, serviceId: service?.id ?? null } });
  }

  async dashboard(user: AuthUser, now = new Date()) {
    const p = await this.db.vendorProfile.findUnique({
      where: { userId: user.id },
      select: { businessName: true, plan: true, createdAt: true, visitTimes: true, ratingAvg: true, reviewCount: true, _count: { select: { portfolio: true } } },
    });
    const [services, views, requests] = await Promise.all([
      this.db.service.findMany({
        where: { vendorId: user.id },
        orderBy: { updatedAt: 'desc' },
        select: { slug: true, title: true, status: true, updatedAt: true, category: { select: { name: true } } },
      }),
      this.db.profileView.count({ where: { vendorId: user.id, viewedAt: { gte: pkDayStart(now, 6) } } }),
      this.db.booking.count({ where: { vendorId: user.id, createdAt: { gte: monthStart(now) } } }),
    ]);
    const count = (s: string) => services.filter((x) => x.status === s).length;
    const plan = p?.plan ?? 'basic';

    return {
      business: p?.businessName ?? null,
      memberSince: p?.createdAt ?? null,
      plan,
      steps: [
        { label: 'Add your details', done: !!p, href: '/vendor/profile' },
        { label: 'Add a service', done: services.length > 0, href: '/vendor/services' },
        { label: 'Upload 3 photos', done: (p?._count.portfolio ?? 0) >= 3, href: '/vendor/portfolio' },
        { label: 'Set visit times', done: (p?.visitTimes.length ?? 0) > 0, href: '/vendor/profile#hours' },
        { label: 'Get verified', done: plan !== 'basic', href: '/vendor/plan' },
      ],
      stats: {
        views,
        requests: { used: requests, limit: plan === 'basic' ? BASIC_MONTHLY_REQUESTS : null },
        services: { live: count('live'), underReview: count('under_review'), changesNeeded: count('changes_needed'), paused: count('paused') },
        rating: p?.ratingAvg ?? 0,
        reviews: p?.reviewCount ?? 0,
      },
      services: services.slice(0, 5).map((s) => ({ id: s.slug, title: s.title, category: s.category.name, status: s.status, updatedAt: s.updatedAt })),
    };
  }

  /** The last `days` days (today included) next to the same length of time before. */
  async analytics(user: AuthUser, days: 7 | 30, now = new Date()) {
    const since = pkDayStart(now, days - 1);
    const before = new Date(since.getTime() - days * DAY_MS);
    const inPeriod = { gte: since };
    const vendorId = user.id;

    const [viewRows, viewsBefore, sources, contacts, bookings, done, services] = await Promise.all([
      this.db.profileView.findMany({ where: { vendorId, viewedAt: inPeriod }, select: { viewedAt: true, serviceId: true } }),
      this.db.profileView.count({ where: { vendorId, viewedAt: { gte: before, lt: since } } }),
      this.db.profileView.groupBy({ by: ['source'], where: { vendorId, viewedAt: inPeriod }, _count: true }),
      this.db.conversation.count({ where: { vendorId, createdAt: inPeriod } }),
      this.db.booking.findMany({
        where: { vendorId, createdAt: inPeriod },
        select: {
          serviceId: true,
          createdAt: true,
          answeredAt: true,
          area: { select: { name: true } },
          events: { where: { text: ACCEPTED_EVENT }, select: { id: true }, take: 1 },
        },
      }),
      this.db.cashRecord.findMany({ where: { vendorId, recordedAt: inPeriod }, select: { booking: { select: { serviceId: true } } } }),
      this.db.service.findMany({ where: { vendorId }, orderBy: { createdAt: 'asc' }, select: { id: true, title: true } }),
    ]);

    const answered = bookings.filter((b) => b.answeredAt);
    const replyMins = answered.length
      ? Math.round(answered.reduce((s, b) => s + (b.answeredAt!.getTime() - b.createdAt.getTime()), 0) / answered.length / 60_000)
      : null;

    // Views per day for a week; per 5 days for a month.
    const bucketDays = days === 7 ? 1 : 5;
    const daily = Array.from({ length: days / bucketDays }, (_, i) => {
      const start = since.getTime() + i * bucketDays * DAY_MS;
      const end = start + bucketDays * DAY_MS;
      return {
        label: days === 7 ? pkDay(new Date(start)).weekDay : dayLabel.format(new Date(start)),
        views: viewRows.filter((v) => v.viewedAt.getTime() >= start && v.viewedAt.getTime() < end).length,
      };
    });

    const areaCounts = new Map<string, number>();
    for (const b of bookings) areaCounts.set(b.area.name, (areaCounts.get(b.area.name) ?? 0) + 1);

    return {
      days,
      views: viewRows.length,
      viewsBefore,
      contacts,
      requests: bookings.length,
      accepted: bookings.filter((b) => b.events.length).length,
      done: done.length,
      replyMins,
      daily,
      sources: sources
        .map((s) => ({ label: sourceLabels[s.source] ?? sourceLabels.direct!, share: pct(s._count, viewRows.length) }))
        .sort((a, b) => b.share - a.share),
      services: services.map((s) => ({
        title: s.title,
        views: viewRows.filter((v) => v.serviceId === s.id).length,
        requests: bookings.filter((b) => b.serviceId === s.id).length,
        done: done.filter((d) => d.booking.serviceId === s.id).length,
      })),
      areas: [...areaCounts]
        .map(([name, requests]) => ({ name, requests }))
        .sort((a, b) => b.requests - a.requests)
        .slice(0, 6),
    };
  }
}
