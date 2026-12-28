import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { Plan, Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../database/prisma.service.js';
import { BOOST_DAYS, DAY_MS, PLAN_DAYS, planItemLabel, planLabel } from '../../common/labels.js';
import type { AuthUser } from '../auth/auth.types.js';
import { AuditService } from '../audit/audit.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import type { PaymentDto, RequestStateDto } from './dto/plan-admin.schema.js';

const methodLabel = { cash_at_office: 'Cash at office', jazzcash: 'JazzCash', easypaisa: 'Easypaisa', bank_transfer: 'Bank transfer' } as const;
const stateLabel = { new: 'New', contacted: 'Contacted', done: 'Active', declined: 'Declined' } as const;

/** Admin: plan and boost requests, turning plans on by hand, and the fees vendors paid. */
@Injectable()
export class PlansAdminService {
  constructor(
    private readonly db: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  async requests() {
    const rows = await this.db.planRequest.findMany({
      orderBy: { createdAt: 'desc' },
      take: 200,
      select: {
        id: true,
        item: true,
        state: true,
        serviceId: true,
        createdAt: true,
        vendor: { select: { userId: true, businessName: true, plan: true, user: { select: { name: true, phone: true } } } },
      },
    });
    const serviceIds = rows.map((r) => r.serviceId).filter((x): x is string => !!x);
    const services = new Map((await this.db.service.findMany({ where: { id: { in: serviceIds } }, select: { id: true, title: true } })).map((s) => [s.id, s.title]));
    return rows.map((r) => ({
      id: r.id,
      vendorId: r.vendor.userId,
      vendor: r.vendor.user.name,
      business: r.vendor.businessName || r.vendor.user.name,
      phone: r.vendor.user.phone ?? '',
      current: planLabel[r.vendor.plan],
      wants: planItemLabel[r.item],
      service: r.serviceId ? (services.get(r.serviceId) ?? null) : null,
      date: r.createdAt,
      state: stateLabel[r.state],
    }));
  }

  /** Vendors on a paid plan, soonest renewal first: our team calls them before it ends. */
  async paid() {
    const rows = await this.db.vendorProfile.findMany({
      where: { plan: { not: 'basic' } },
      orderBy: { planUntil: 'asc' },
      select: { userId: true, businessName: true, plan: true, planUntil: true, user: { select: { name: true, phone: true } } },
    });
    return rows.map((v) => ({ id: v.userId, business: v.businessName || v.user.name, phone: v.user.phone ?? '', plan: planLabel[v.plan], planEnds: v.planUntil }));
  }

  async setRequest(admin: AuthUser, id: string, dto: RequestStateDto) {
    const r = await this.db.planRequest.findUnique({ where: { id }, select: { vendorId: true, item: true, serviceId: true, state: true } });
    if (!r) throw new NotFoundException('Request not found.');
    if (r.state === 'done' || r.state === 'declined') throw new ConflictException('This request is already finished.');
    if (dto.state === 'contacted' && r.state !== 'new') throw new ConflictException('The vendor was already called.');

    await this.db.$transaction(async (tx) => {
      const moved = await tx.planRequest.updateMany({ where: { id, state: r.state }, data: { state: dto.state } });
      if (!moved.count) throw new ConflictException('This request just changed. Refresh to see it.');
      if (dto.state === 'done') {
        if (r.item === 'boost') await this.startBoost(admin, tx, r.vendorId, r.serviceId);
        else await this.writePlan(admin, tx, r.vendorId, r.item);
      }
      await this.audit.record(admin, { action: `plan_request.${dto.state}`, targetType: 'plan_request', targetId: id }, tx);
    });

    if (dto.state === 'done') {
      await this.notifications.notify(r.vendorId, {
        kind: 'plan',
        title: r.item === 'boost' ? 'Boost is on' : `${planItemLabel[r.item]} plan is on`,
        text: r.item === 'boost' ? `Your service is boosted for ${BOOST_DAYS} days.` : `Thank you! Your ${planItemLabel[r.item]} plan runs for ${PLAN_DAYS} days.`,
        link: '/vendor/plan',
      });
    } else if (dto.state === 'declined') {
      await this.notifications.notify(r.vendorId, {
        kind: 'plan',
        title: 'Request closed',
        text: `Your ${planItemLabel[r.item]} request was closed. Call us if you still want it.`,
        link: '/vendor/plan',
      });
    }
    return this.requests();
  }

  /** Sets a plan by hand from a vendor's admin page. */
  async setPlan(admin: AuthUser, vendorId: string, plan: Plan) {
    await this.db.$transaction((tx) => this.writePlan(admin, tx, vendorId, plan));
    await this.notifications.notify(vendorId, {
      kind: 'plan',
      title: plan === 'basic' ? 'Plan changed to Basic' : `${planLabel[plan]} plan is on`,
      text: plan === 'basic' ? 'Your plan is now Basic.' : `Your ${planLabel[plan]} plan runs for ${PLAN_DAYS} days.`,
      link: '/vendor/plan',
    });
  }

  async payments() {
    const rows = await this.db.planPayment.findMany({
      orderBy: { paidAt: 'desc' },
      take: 300,
      select: {
        receipt: true,
        item: true,
        amount: true,
        method: true,
        transactionId: true,
        paidAt: true,
        vendorId: true,
        vendor: { select: { businessName: true, user: { select: { name: true } } } },
        recordedBy: { select: { name: true } },
      },
    });
    return rows.map((p) => ({
      id: `P-${p.receipt}`,
      date: p.paidAt,
      vendor: p.vendor.businessName || p.vendor.user.name,
      vendorId: p.vendorId,
      item: planItemLabel[p.item],
      amount: p.amount,
      method: methodLabel[p.method],
      reference: p.transactionId,
      by: p.recordedBy.name,
    }));
  }

  async addPayment(admin: AuthUser, dto: PaymentDto) {
    const vendor = await this.db.vendorProfile.findUnique({ where: { userId: dto.vendorId }, select: { userId: true } });
    if (!vendor) throw new BadRequestException(['vendorId: Choose the vendor.']);
    const p = await this.db.$transaction(async (tx) => {
      const saved = await tx.planPayment.create({
        data: {
          vendorId: dto.vendorId,
          item: dto.item,
          amount: dto.amount,
          method: dto.method,
          transactionId: dto.method === 'cash_at_office' ? null : dto.transactionId!,
          recordedById: admin.id,
          paidAt: new Date(),
        },
      });
      await this.audit.record(admin, { action: 'payment.add', targetType: 'plan_payment', targetId: saved.id, data: { amount: dto.amount, item: dto.item } }, tx);
      return saved;
    });
    return { id: `P-${p.receipt}` };
  }

  private async writePlan(admin: AuthUser, tx: Prisma.TransactionClient, vendorId: string, plan: Plan) {
    const until = plan === 'basic' ? null : new Date(Date.now() + PLAN_DAYS * DAY_MS);
    await tx.vendorProfile.update({ where: { userId: vendorId }, data: { plan, planUntil: until } });
    await this.audit.record(admin, { action: 'vendor.plan', targetType: 'user', targetId: vendorId, data: { plan } }, tx);
  }

  private async startBoost(admin: AuthUser, tx: Prisma.TransactionClient, vendorId: string, serviceId: string | null) {
    if (!serviceId || !(await tx.service.count({ where: { id: serviceId, vendorId, status: 'live' } }))) {
      throw new ConflictException('The service to boost is not live any more. Decline this request.');
    }
    const now = new Date();
    await tx.boost.create({ data: { vendorId, serviceId, startsAt: now, endsAt: new Date(now.getTime() + BOOST_DAYS * DAY_MS), createdById: admin.id } });
  }
}
