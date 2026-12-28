import { Policy } from '@nestjs/authorization';
import type { AdminRole } from '../../generated/prisma/client.js';
import { PrismaService } from '../../database/prisma.service.js';
import type { AuthUser } from '../auth/auth.types.js';

/**
 * What each admin may open. Owner: everything. Support: customers, vendors, bookings, reviews and complaints.
 * Checks: verification and service approvals only. The role is read on every request, so a change applies at once.
 */
@Policy()
export class AdminPolicy {
  constructor(private readonly db: PrismaService) {}

  private async role(user: AuthUser | null): Promise<AdminRole | null> {
    if (user?.role !== 'admin') return null;
    const member = await this.db.adminMember.findUnique({ where: { userId: user.id }, select: { role: true } });
    return member?.role ?? null;
  }

  /** Any admin team member: the dashboard. */
  async any(user: AuthUser | null) {
    return (await this.role(user)) !== null;
  }

  async owner(user: AuthUser | null) {
    return (await this.role(user)) === 'owner';
  }

  async support(user: AuthUser | null) {
    const role = await this.role(user);
    return role === 'owner' || role === 'support';
  }

  async checks(user: AuthUser | null) {
    const role = await this.role(user);
    return role === 'owner' || role === 'checks';
  }
}

/** Which admin pages each role opens; the website hides the others. */
export const adminAreas: Record<AdminRole, string[]> = {
  owner: ['dashboard', 'bookings', 'vendors', 'verification', 'services', 'plans', 'cash', 'complaints', 'reviews', 'customers', 'categories', 'cities', 'reports', 'settings'],
  support: ['dashboard', 'bookings', 'vendors', 'complaints', 'reviews', 'customers'],
  checks: ['dashboard', 'verification', 'services'],
};
