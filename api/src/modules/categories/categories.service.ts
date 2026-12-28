import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';

@Injectable()
export class CategoriesService {
  constructor(private readonly db: PrismaService) {}

  /** Shown categories in their set order, each with how many active vendors offer a live service in it. */
  async list() {
    const [categories, offers] = await Promise.all([
      this.db.category.findMany({
        where: { shown: true },
        orderBy: { sortOrder: 'asc' },
        select: { id: true, slug: true, name: true, group: true, icon: true },
      }),
      // One row per (category, vendor) pair, so a vendor with two services counts once.
      this.db.service.findMany({
        where: { status: 'live', vendor: { user: { status: 'active' } } },
        distinct: ['categoryId', 'vendorId'],
        select: { categoryId: true },
      }),
    ]);
    const vendorsPer = new Map<string, number>();
    for (const o of offers) vendorsPer.set(o.categoryId, (vendorsPer.get(o.categoryId) ?? 0) + 1);
    return categories.map(({ id, ...c }) => ({ ...c, vendors: vendorsPer.get(id) ?? 0 }));
  }

  /** Every category for a vendor's forms, hidden ones too, so vendors can join a new category before it shows. */
  async forVendors() {
    return this.db.category.findMany({ orderBy: { sortOrder: 'asc' }, select: { slug: true, name: true, group: true, icon: true, shown: true } });
  }
}
