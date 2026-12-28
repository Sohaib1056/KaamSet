import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../database/prisma.service.js';
import { planLabel } from '../../common/labels.js';
import type { AdminReasonDto } from '../../common/schemas-admin.js';
import type { AuthUser } from '../auth/auth.types.js';
import { AuditService } from '../audit/audit.service.js';
import { PlansAdminService } from '../plans/plans-admin.service.js';
import { RealtimeGateway } from '../realtime/realtime.gateway.js';
import type { SetPlanDto } from './dto/vendor-admin.schema.js';

const vendorSelect = {
  id: true,
  name: true,
  email: true,
  phone: true,
  status: true,
  statusReason: true,
  createdAt: true,
  vendor: {
    select: {
      slug: true,
      businessName: true,
      plan: true,
      planUntil: true,
      ratingAvg: true,
      reviewCount: true,
      jobsDone: true,
      category: { select: { name: true } },
      area: { select: { name: true } },
      badges: { select: { level: true } },
      _count: { select: { services: true } },
    },
  },
} satisfies Prisma.UserSelect;

type VendorRow = Prisma.UserGetPayload<{ select: typeof vendorSelect }>;

const view = (u: VendorRow) => ({
  id: u.id,
  slug: u.vendor?.slug ?? null,
  name: u.name,
  business: u.vendor?.businessName || u.name,
  category: u.vendor?.category?.name ?? 'Not set',
  area: u.vendor?.area.name ?? 'Not set',
  phone: u.phone ?? '',
  email: u.email,
  plan: planLabel[u.vendor?.plan ?? 'basic'],
  planEnds: u.vendor?.planUntil ?? null,
  level: u.vendor?.badges.length ?? 0,
  levels: u.vendor?.badges.map((b) => b.level).sort() ?? [],
  services: u.vendor?._count.services ?? 0,
  rating: u.vendor?.ratingAvg ?? 0,
  reviews: u.vendor?.reviewCount ?? 0,
  jobsDone: u.vendor?.jobsDone ?? 0,
  joined: u.createdAt,
  state: u.status === 'active' ? ('Active' as const) : ('Suspended' as const),
  stateReason: u.statusReason,
});

/** Admin: every vendor, suspending and restoring them, and turning plans on by hand. */
@Injectable()
export class VendorsAdminService {
  constructor(
    private readonly db: PrismaService,
    private readonly audit: AuditService,
    private readonly plans: PlansAdminService,
    private readonly realtime: RealtimeGateway,
  ) {}

  async list() {
    const rows = await this.db.user.findMany({ where: { role: 'vendor' }, select: vendorSelect, orderBy: { createdAt: 'desc' } });
    return rows.map(view);
  }

  async get(id: string) {
    const u = await this.db.user.findFirst({ where: { id, role: 'vendor' }, select: vendorSelect });
    if (!u) throw new NotFoundException('Vendor not found.');
    const services = await this.db.service.findMany({
      where: { vendorId: id },
      orderBy: { updatedAt: 'desc' },
      select: { id: true, title: true, status: true, category: { select: { name: true } } },
    });
    return { ...view(u), serviceList: services.map((s) => ({ id: s.id, title: s.title, status: s.status, category: s.category.name })) };
  }

  async suspend(admin: AuthUser, id: string, dto: AdminReasonDto) {
    await this.get(id);
    await this.db.$transaction(async (tx) => {
      const moved = await tx.user.updateMany({ where: { id, status: 'active' }, data: { status: 'suspended', statusReason: dto.reason } });
      if (!moved.count) throw new ConflictException('This vendor is already suspended.');
      await this.audit.record(admin, { action: 'vendor.suspend', targetType: 'user', targetId: id, reason: dto.reason }, tx);
    });
    // Signed-out at once: sessions check the status on every request, and open sockets close now.
    this.realtime.disconnectUser(id);
    return this.get(id);
  }

  async restore(admin: AuthUser, id: string) {
    await this.get(id);
    await this.db.$transaction(async (tx) => {
      const moved = await tx.user.updateMany({ where: { id, status: 'suspended' }, data: { status: 'active', statusReason: null } });
      if (!moved.count) throw new ConflictException('This vendor is not suspended.');
      await this.audit.record(admin, { action: 'vendor.restore', targetType: 'user', targetId: id }, tx);
    });
    return this.get(id);
  }

  /** Turns a plan on (or back to Basic) once the vendor has paid our team outside the app. */
  async setPlan(admin: AuthUser, id: string, dto: SetPlanDto) {
    const profile = await this.db.vendorProfile.findUnique({ where: { userId: id }, select: { plan: true } });
    if (!profile) throw new ConflictException('This vendor has not filled in a profile yet.');
    await this.plans.setPlan(admin, id, dto.plan);
    return this.get(id);
  }
}
