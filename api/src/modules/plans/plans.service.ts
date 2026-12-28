import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import type { AuthUser } from '../auth/auth.types.js';
import type { PlanRequestDto } from './dto/plan-request.schema.js';

const DEFAULT_PRICES = { verified: 999, featured: 2499, boost: 500 };
const planRank = { basic: 0, verified: 1, featured: 2 } as const;

/**
 * Plans are paid in cash or by bank transfer, never online: a vendor asks here,
 * our team calls them, and turns the plan on by hand once it is paid.
 */
@Injectable()
export class PlansService {
  constructor(private readonly db: PrismaService) {}

  async overview(user: AuthUser) {
    const [profile, prices, requests] = await Promise.all([
      this.db.vendorProfile.findUnique({ where: { userId: user.id }, select: { plan: true, planUntil: true } }),
      this.db.setting.findUnique({ where: { key: 'plan_prices' }, select: { value: true } }),
      this.db.planRequest.findMany({
        where: { vendorId: user.id, state: { in: ['new', 'contacted'] } },
        orderBy: { createdAt: 'desc' },
        select: { id: true, item: true, serviceId: true, state: true, createdAt: true },
      }),
    ]);
    return {
      plan: profile?.plan ?? 'basic',
      planUntil: profile?.planUntil ?? null,
      prices: { ...DEFAULT_PRICES, ...(prices?.value as Partial<typeof DEFAULT_PRICES> | undefined) },
      openRequests: requests,
    };
  }

  async request(user: AuthUser, dto: PlanRequestDto) {
    const profile = await this.db.vendorProfile.findUnique({ where: { userId: user.id }, select: { plan: true } });
    if (!profile) throw new ConflictException('Fill in your profile first.');

    const serviceId = dto.item === 'boost' ? dto.serviceId : null;
    if (dto.item !== 'boost' && planRank[profile.plan] >= planRank[dto.item]) {
      throw new ConflictException(`You already have the ${profile.plan === 'featured' ? 'Featured' : 'Verified'} plan.`);
    }
    if (serviceId && !(await this.db.service.count({ where: { id: serviceId, vendorId: user.id, status: 'live' } }))) {
      throw new BadRequestException(['serviceId: Only a live service can be boosted.']);
    }
    const open = await this.db.planRequest.count({ where: { vendorId: user.id, item: dto.item, serviceId, state: { in: ['new', 'contacted'] } } });
    if (open) throw new ConflictException('Your request is already with our team. We will call you soon.');

    await this.db.planRequest.create({ data: { vendorId: user.id, item: dto.item, serviceId } });
    return this.overview(user);
  }
}
