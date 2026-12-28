import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import type { AuthUser } from '../auth/auth.types.js';
import { publicVendor, VendorsService } from '../vendors/vendors.service.js';

@Injectable()
export class SavedService {
  constructor(
    private readonly db: PrismaService,
    private readonly vendors: VendorsService,
  ) {}

  /** Saved professionals that are still public, as search cards. */
  list(user: AuthUser) {
    return this.vendors.cards({ savedBy: { some: { customerId: user.id } } });
  }

  async save(user: AuthUser, slug: string) {
    const vendor = await this.db.vendorProfile.findFirst({ where: { slug, ...publicVendor }, select: { userId: true } });
    if (!vendor) throw new NotFoundException('This professional is not on KaamSet any more.');
    await this.db.savedVendor.createMany({ data: [{ customerId: user.id, vendorId: vendor.userId }], skipDuplicates: true });
  }

  async remove(user: AuthUser, slug: string) {
    await this.db.savedVendor.deleteMany({ where: { customerId: user.id, vendor: { slug } } });
  }
}
