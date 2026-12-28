import { ConflictException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import type { AuthUser } from '../auth/auth.types.js';
import type { VendorSettingsDto } from './dto/vendor-settings.schema.js';

const DAY = 24 * 3600 * 1000;
const backOnDays = { tomorrow: 1, '3days': 3, week: 7 } as const;

/**
 * The vendor's Settings page: taking new work (with an optional time to turn it back on, which
 * the reminders job does) and which email alerts they get. Alerts live in user_settings.
 */
@Injectable()
export class VendorSettingsService {
  constructor(private readonly db: PrismaService) {}

  async get(user: AuthUser) {
    const u = await this.db.user.findUniqueOrThrow({
      where: { id: user.id },
      select: { settings: true, vendor: { select: { takingWork: true, backToWorkAt: true } } },
    });
    const s = u.settings;
    return {
      takingWork: u.vendor?.takingWork ?? true,
      backToWorkAt: u.vendor?.backToWorkAt ?? null,
      alerts: {
        requests: s?.alertRequests ?? true,
        messages: s?.alertMessages ?? true,
        jobs: s?.alertNearbyJobs ?? true,
        reviews: s?.alertReviews ?? true,
      },
    };
  }

  async save(user: AuthUser, dto: VendorSettingsDto) {
    const current = await this.db.vendorProfile.findUnique({ where: { userId: user.id }, select: { backToWorkAt: true } });
    const backToWorkAt =
      dto.takingWork || dto.backOn === 'manual'
        ? null
        : dto.backOn === 'keep'
          ? (current?.backToWorkAt ?? null)
          : new Date(Date.now() + backOnDays[dto.backOn] * DAY);
    const alerts = { alertRequests: dto.alerts.requests, alertMessages: dto.alerts.messages, alertNearbyJobs: dto.alerts.jobs, alertReviews: dto.alerts.reviews };
    await this.db.$transaction(async (tx) => {
      const done = await tx.vendorProfile.updateMany({ where: { userId: user.id }, data: { takingWork: dto.takingWork, backToWorkAt } });
      if (!done.count) throw new ConflictException('Set up your profile first.');
      await tx.userSettings.upsert({ where: { userId: user.id }, create: { userId: user.id, ...alerts }, update: alerts });
    });
    return this.get(user);
  }
}
