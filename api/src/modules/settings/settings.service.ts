import { randomBytes } from 'node:crypto';
import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../database/prisma.service.js';
import type { AuthUser } from '../auth/auth.types.js';
import { adminAreas } from '../audit/admin.policy.js';
import { AuditService } from '../audit/audit.service.js';
import { RealtimeGateway } from '../realtime/realtime.gateway.js';
import type { SettingsDto, TeamMemberDto } from './dto/settings.schema.js';

const defaults: SettingsDto = {
  contact: { phone: '03000000000', whatsapp: '03000000000', email: 'support@kaamset.pk', address: 'Gujranwala' },
  prices: { verified: 999, featured: 2499, boost: 500 },
  vendorSignupOpen: true,
};

const roleLabel = { owner: 'Owner', support: 'Support', checks: 'Checks' } as const;

/** Admin: site settings, the admin team, and the audit log. */
@Injectable()
export class SettingsService {
  constructor(
    private readonly db: PrismaService,
    private readonly hasher: PasswordHasher,
    private readonly audit: AuditService,
    private readonly realtime: RealtimeGateway,
  ) {}

  /** Who is signed in to the admin portal, and which pages they open. */
  async me(user: AuthUser) {
    const m = await this.db.adminMember.findUniqueOrThrow({ where: { userId: user.id }, select: { role: true } });
    return { name: user.name, email: user.email, role: roleLabel[m.role], areas: adminAreas[m.role] };
  }

  async get(): Promise<SettingsDto> {
    const rows = await this.db.setting.findMany({ where: { key: { in: ['contact', 'plan_prices', 'vendor_signup_open'] } } });
    const value = (key: string) => rows.find((r) => r.key === key)?.value;
    return {
      contact: { ...defaults.contact, ...(value('contact') as Partial<SettingsDto['contact']> | undefined) },
      prices: { ...defaults.prices, ...(value('plan_prices') as Partial<SettingsDto['prices']> | undefined) },
      vendorSignupOpen: value('vendor_signup_open') !== false,
    };
  }

  async save(admin: AuthUser, dto: SettingsDto) {
    const entries: [string, Prisma.InputJsonValue][] = [
      ['contact', dto.contact],
      ['plan_prices', dto.prices],
      ['vendor_signup_open', dto.vendorSignupOpen],
    ];
    await this.db.$transaction(async (tx) => {
      for (const [key, value] of entries) {
        await tx.setting.upsert({ where: { key }, create: { key, value, updatedById: admin.id }, update: { value, updatedById: admin.id } });
      }
      await this.audit.record(admin, { action: 'settings.save', targetType: 'settings', targetId: 'site', data: dto }, tx);
    });
    return this.get();
  }

  async team(admin: AuthUser) {
    const rows = await this.db.adminMember.findMany({
      where: { user: { status: 'active' } },
      orderBy: { createdAt: 'asc' },
      select: { role: true, user: { select: { id: true, name: true, email: true, phone: true } } },
    });
    return rows.map((m) => ({ id: m.user.id, name: m.user.name, email: m.user.email, phone: m.user.phone ?? '', role: roleLabel[m.role], you: m.user.id === admin.id }));
  }

  async addMember(admin: AuthUser, dto: TeamMemberDto) {
    // A random password nobody knows: the new member sets their own with "Forgot password".
    const passwordHash = await this.hasher.hash(randomBytes(24).toString('base64url'));
    try {
      await this.db.$transaction(async (tx) => {
        const u = await tx.user.create({ data: { role: 'admin', name: dto.name, email: dto.email, phone: dto.phone ?? null, passwordHash } });
        await tx.adminMember.create({ data: { userId: u.id, role: dto.role, addedById: admin.id } });
        await this.audit.record(admin, { action: 'team.add', targetType: 'user', targetId: u.id, data: { role: dto.role } }, tx);
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        throw new BadRequestException([`${String(e.meta?.target).includes('phone') ? 'phone' : 'email'}: This is already used by another account.`]);
      }
      throw e;
    }
    return this.team(admin);
  }

  /** Takes someone off the team: their account is closed and they are signed out at once. */
  async removeMember(admin: AuthUser, id: string) {
    if (id === admin.id) throw new ConflictException('You cannot remove yourself.');
    const m = await this.db.adminMember.findUnique({ where: { userId: id }, select: { role: true } });
    if (!m) throw new NotFoundException('Team member not found.');
    if (m.role === 'owner' && (await this.db.adminMember.count({ where: { role: 'owner', user: { status: 'active' } } })) <= 1) {
      throw new ConflictException('The team needs at least one owner.');
    }
    await this.db.$transaction(async (tx) => {
      await tx.user.update({ where: { id }, data: { status: 'blocked', statusReason: 'Removed from the admin team.' } });
      await tx.session.deleteMany({ where: { userId: id } });
      await this.audit.record(admin, { action: 'team.remove', targetType: 'user', targetId: id }, tx);
    });
    this.realtime.disconnectUser(id);
    return this.team(admin);
  }
}
