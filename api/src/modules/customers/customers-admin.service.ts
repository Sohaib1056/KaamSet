import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../database/prisma.service.js';
import { bookingStatusLabel } from '../../common/labels.js';
import type { AdminReasonDto } from '../../common/schemas-admin.js';
import type { AuthUser } from '../auth/auth.types.js';
import { AuditService } from '../audit/audit.service.js';
import { RealtimeGateway } from '../realtime/realtime.gateway.js';

const select = {
  id: true,
  name: true,
  email: true,
  phone: true,
  status: true,
  statusReason: true,
  createdAt: true,
  lastSeenAt: true,
  area: { select: { name: true } },
  _count: { select: { bookingsAsCustomer: true, jobPosts: true, reviewsWritten: true, complaintsAgainst: true } },
} satisfies Prisma.UserSelect;

const view = (u: Prisma.UserGetPayload<{ select: typeof select }>) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  phone: u.phone ?? '',
  area: u.area?.name ?? 'Not set',
  joined: u.createdAt,
  lastActive: u.lastSeenAt,
  bookings: u._count.bookingsAsCustomer,
  jobPosts: u._count.jobPosts,
  reviews: u._count.reviewsWritten,
  complaints: u._count.complaintsAgainst,
  state: u.status === 'active' ? ('Active' as const) : ('Blocked' as const),
  stateReason: u.statusReason,
});

/** Admin: customers, their history, and blocking someone who breaks the rules. */
@Injectable()
export class CustomersAdminService {
  constructor(
    private readonly db: PrismaService,
    private readonly audit: AuditService,
    private readonly realtime: RealtimeGateway,
  ) {}

  async list() {
    const rows = await this.db.user.findMany({ where: { role: 'customer' }, select, orderBy: { createdAt: 'desc' } });
    return rows.map(view);
  }

  async get(id: string) {
    const u = await this.db.user.findFirst({ where: { id, role: 'customer' }, select });
    if (!u) throw new NotFoundException('Customer not found.');
    const [history, complaints] = await Promise.all([
      this.db.booking.findMany({
        where: { customerId: id },
        orderBy: { visitStart: 'desc' },
        take: 50,
        select: { number: true, status: true, visitStart: true, service: { select: { title: true } }, vendor: { select: { businessName: true, user: { select: { name: true } } } } },
      }),
      this.db.complaint.findMany({
        where: { OR: [{ raisedById: id }, { againstId: id }] },
        orderBy: { createdAt: 'desc' },
        select: { number: true, reason: true, state: true, raisedById: true, createdAt: true },
      }),
    ]);
    return {
      ...view(u),
      history: history.map((b) => ({
        id: `J-${b.number}`,
        number: b.number,
        service: b.service.title,
        vendor: b.vendor.businessName || b.vendor.user.name,
        date: b.visitStart,
        status: bookingStatusLabel[b.status],
      })),
      related: complaints.map((c) => ({ id: `R-${c.number}`, number: c.number, reason: c.reason, state: c.state, raisedByThem: c.raisedById === id, date: c.createdAt })),
    };
  }

  async block(admin: AuthUser, id: string, dto: AdminReasonDto) {
    await this.get(id);
    await this.db.$transaction(async (tx) => {
      const moved = await tx.user.updateMany({ where: { id, status: 'active' }, data: { status: 'blocked', statusReason: dto.reason } });
      if (!moved.count) throw new ConflictException('This customer is already blocked.');
      await this.audit.record(admin, { action: 'customer.block', targetType: 'user', targetId: id, reason: dto.reason }, tx);
    });
    this.realtime.disconnectUser(id);
    return this.get(id);
  }

  async unblock(admin: AuthUser, id: string) {
    await this.get(id);
    await this.db.$transaction(async (tx) => {
      const moved = await tx.user.updateMany({ where: { id, status: 'blocked' }, data: { status: 'active', statusReason: null } });
      if (!moved.count) throw new ConflictException('This customer is not blocked.');
      await this.audit.record(admin, { action: 'customer.unblock', targetType: 'user', targetId: id }, tx);
    });
    return this.get(id);
  }
}
