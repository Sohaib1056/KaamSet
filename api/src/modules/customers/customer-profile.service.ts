import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import type { AuthUser } from '../auth/auth.types.js';
import { LocationsService } from '../locations/locations.service.js';
import type { CustomerProfileDto } from './dto/customer-profile.schema.js';

/**
 * The customer's My Profile page. Alerts are stored in user_settings:
 * booking updates → alert_requests, messages → alert_messages, replies to needs → alert_nearby_jobs.
 */
@Injectable()
export class CustomerProfileService {
  constructor(
    private readonly db: PrismaService,
    private readonly locations: LocationsService,
  ) {}

  async get(user: AuthUser) {
    const [u, location] = await Promise.all([
      this.db.user.findUniqueOrThrow({
        where: { id: user.id },
        select: { name: true, email: true, phone: true, area: { select: { name: true } }, settings: true },
      }),
      this.locations.pin('users', user.id),
    ]);
    return {
      name: u.name,
      email: u.email,
      phone: u.phone,
      area: u.area?.name ?? null,
      location,
      alerts: { booking: u.settings?.alertRequests ?? true, chat: u.settings?.alertMessages ?? true, offers: u.settings?.alertNearbyJobs ?? true },
    };
  }

  async save(user: AuthUser, dto: CustomerProfileDto) {
    const current = await this.db.user.findUniqueOrThrow({ where: { id: user.id }, select: { area: { select: { cityId: true } } } });
    // The website now asks only for the map pin; the area stays as it was unless sent.
    const areaId = dto.area === undefined ? undefined : dto.area ? await this.locations.areaId(dto.area, current.area?.cityId, 'area') : null;
    const alerts = { alertRequests: dto.alerts.booking, alertMessages: dto.alerts.chat, alertNearbyJobs: dto.alerts.offers };
    await this.db.user.update({
      where: { id: user.id },
      data: { name: dto.name, areaId, settings: { upsert: { create: alerts, update: alerts } } },
    });
    if (dto.location !== undefined) await this.locations.setPin('users', user.id, dto.location, areaId);
    return this.get(user);
  }
}
