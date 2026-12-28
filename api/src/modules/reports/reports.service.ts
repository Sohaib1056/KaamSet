import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import { DAY_MS, planLabel } from '../../common/labels.js';
import { monthStart } from '../bookings/visit-slots.js';
import type { ReportPeriod } from './dto/report.schema.js';

const DEFAULT_PRICES = { verified: 999, featured: 2499, boost: 500 };
const dayFormat = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Karachi', day: 'numeric', month: 'short' });

/** The 1st of the month `back` months before the current one, Pakistan time. */
function monthsBack(now: Date, back: number) {
  let start = monthStart(now);
  for (let i = 0; i < back; i++) start = monthStart(new Date(start.getTime() - DAY_MS));
  return start;
}

/** Admin: the dashboard and the monthly reports. Money is what people recorded by hand; nothing moves through KaamSet. */
@Injectable()
export class ReportsService {
  constructor(private readonly db: PrismaService) {}

  async dashboard(now = new Date()) {
    const weekAgo = new Date(now.getTime() - 7 * DAY_MS);
    const [customers, customersNew, vendors, vendorsNew, byPlan, prices, verifications, services, planRequests, complaints, newest] = await Promise.all([
      this.db.user.count({ where: { role: 'customer' } }),
      this.db.user.count({ where: { role: 'customer', createdAt: { gte: weekAgo } } }),
      this.db.user.count({ where: { role: 'vendor' } }),
      this.db.user.count({ where: { role: 'vendor', createdAt: { gte: weekAgo } } }),
      this.db.vendorProfile.groupBy({ by: ['plan'], _count: true }),
      this.prices(),
      this.db.verificationRequest.findMany({
        where: { status: 'submitted' },
        orderBy: { createdAt: 'asc' },
        select: { id: true, level: true, createdAt: true, vendor: { select: { businessName: true, user: { select: { name: true } } } } },
      }),
      this.db.service.findMany({
        where: { status: 'under_review' },
        orderBy: { updatedAt: 'asc' },
        select: { id: true, title: true, updatedAt: true, vendor: { select: { businessName: true, user: { select: { name: true } } } } },
      }),
      this.db.planRequest.findMany({
        where: { state: { in: ['new', 'contacted'] } },
        orderBy: { createdAt: 'asc' },
        select: { id: true, item: true, state: true, vendor: { select: { businessName: true, user: { select: { name: true } } } } },
      }),
      this.db.complaint.findMany({
        where: { state: { not: 'resolved' } },
        orderBy: [{ urgent: 'desc' }, { createdAt: 'asc' }],
        select: { number: true, reason: true, state: true, raisedBy: { select: { name: true, role: true } } },
      }),
      this.db.user.findMany({
        where: { role: 'vendor' },
        orderBy: { createdAt: 'desc' },
        take: 4,
        select: { id: true, name: true, createdAt: true, vendor: { select: { businessName: true, category: { select: { name: true } }, area: { select: { name: true } } } } },
      }),
    ]);
    const count = (p: 'basic' | 'verified' | 'featured') => byPlan.find((x) => x.plan === p)?._count ?? 0;
    const business = (v: { businessName: string | null; user: { name: string } }) => v.businessName || v.user.name;
    return {
      customers: { total: customers, thisWeek: customersNew },
      vendors: { total: vendors, thisWeek: vendorsNew },
      paidPlans: { total: count('verified') + count('featured'), monthly: count('verified') * prices.verified + count('featured') * prices.featured },
      byPlan: (['basic', 'verified', 'featured'] as const).map((p) => ({ plan: planLabel[p], count: count(p) })),
      verification: { count: verifications.length, rows: verifications.slice(0, 3).map((r) => ({ key: r.id, main: business(r.vendor), sub: `Level ${r.level}`, side: r.createdAt })) },
      services: { count: services.length, rows: services.slice(0, 3).map((s) => ({ key: s.id, main: s.title, sub: business(s.vendor), side: s.updatedAt })) },
      planRequests: {
        count: planRequests.length,
        rows: planRequests.slice(0, 3).map((r) => ({ key: r.id, main: business(r.vendor), sub: `Wants ${r.item === 'boost' ? 'Boost' : planLabel[r.item]}`, side: r.state === 'new' ? 'New' : 'Contacted' })),
      },
      complaints: {
        count: complaints.length,
        rows: complaints.slice(0, 3).map((c) => ({
          key: `R-${c.number}`,
          main: c.reason,
          sub: `${c.raisedBy.role === 'vendor' ? 'Vendor' : 'Customer'}: ${c.raisedBy.name}`,
          side: c.state === 'open' ? 'Open' : 'In review',
        })),
      },
      newestVendors: newest.map((v) => ({
        id: v.id,
        name: v.name,
        business: v.vendor?.businessName || v.name,
        category: v.vendor?.category?.name ?? 'Not set',
        area: v.vendor?.area.name ?? 'Not set',
        joined: v.createdAt,
      })),
    };
  }

  /** A report for the period, and the one before it to compare with. */
  async report(period: ReportPeriod, now = new Date()) {
    const ranges: Record<ReportPeriod, [Date, Date]> = {
      this_month: [monthsBack(now, 0), now],
      last_month: [monthsBack(now, 1), monthsBack(now, 0)],
      last_3_months: [monthsBack(now, 2), now],
    };
    const [from, to] = ranges[period];
    const current = await this.build(from, to);
    const previous = period === 'this_month' ? await this.build(...ranges.last_month) : null;
    return { period, from, to, current, previous };
  }

  private async build(from: Date, to: Date) {
    const range = { gte: from, lt: to };
    const [bookings, cash, payments, newVendors, newCustomers, byPlan, prices] = await Promise.all([
      this.db.booking.findMany({
        where: { createdAt: range },
        select: { status: true, createdAt: true, area: { select: { name: true } }, service: { select: { category: { select: { name: true } } } } },
      }),
      this.db.cashRecord.findMany({
        where: { recordedAt: range, state: { not: 'missing' } },
        select: { amount: true, booking: { select: { service: { select: { category: { select: { name: true } } } } } } },
      }),
      this.db.planPayment.findMany({ where: { paidAt: range }, select: { item: true, amount: true } }),
      this.db.user.count({ where: { role: 'vendor', createdAt: range } }),
      this.db.user.count({ where: { role: 'customer', createdAt: range } }),
      this.db.vendorProfile.groupBy({ by: ['plan'], _count: true }),
      this.prices(),
    ]);

    const weeks: { label: string; bookings: number; completed: number }[] = [];
    for (let start = from.getTime(); start < to.getTime(); start += 7 * DAY_MS) {
      const end = start + 7 * DAY_MS;
      const inWeek = bookings.filter((b) => b.createdAt.getTime() >= start && b.createdAt.getTime() < end);
      weeks.push({ label: dayFormat.format(new Date(start)), bookings: inWeek.length, completed: inWeek.filter((b) => b.status === 'completed').length });
    }

    const tally = <T>(rows: T[], key: (r: T) => string, value: (r: T) => number = () => 1) => {
      const m = new Map<string, number>();
      for (const r of rows) m.set(key(r), (m.get(key(r)) ?? 0) + value(r));
      return m;
    };
    const catBookings = tally(bookings, (b) => b.service.category.name);
    const catCash = tally(cash, (c) => c.booking.service.category.name, (c) => c.amount ?? 0);
    const areaBookings = tally(bookings, (b) => b.area.name);
    const income = tally(payments, (p) => p.item, (p) => p.amount);
    const count = (p: string) => byPlan.find((x) => x.plan === p)?._count ?? 0;

    return {
      bookings: bookings.length,
      completed: bookings.filter((b) => b.status === 'completed').length,
      cancelled: bookings.filter((b) => b.status === 'cancelled').length,
      cashRecorded: cash.reduce((s, c) => s + (c.amount ?? 0), 0),
      planIncome: (income.get('verified') ?? 0) + (income.get('featured') ?? 0),
      boostIncome: income.get('boost') ?? 0,
      newVendors,
      newCustomers,
      weeks,
      categories: [...new Set([...catBookings.keys(), ...catCash.keys()])]
        .map((name) => ({ name, bookings: catBookings.get(name) ?? 0, cash: catCash.get(name) ?? 0 }))
        .sort((a, b) => b.bookings - a.bookings),
      areas: [...areaBookings].map(([name, n]) => ({ name, bookings: n })).sort((a, b) => b.bookings - a.bookings).slice(0, 10),
      plans: [
        { name: 'Basic', vendors: count('basic'), income: 0 },
        { name: 'Verified', vendors: count('verified'), income: income.get('verified') ?? 0 },
        { name: 'Featured', vendors: count('featured'), income: income.get('featured') ?? 0 },
        { name: 'Boost', vendors: 0, income: income.get('boost') ?? 0 },
      ],
      prices,
    };
  }

  private async prices() {
    const s = await this.db.setting.findUnique({ where: { key: 'plan_prices' }, select: { value: true } });
    return { ...DEFAULT_PRICES, ...(s?.value as Partial<typeof DEFAULT_PRICES> | undefined) };
  }
}
