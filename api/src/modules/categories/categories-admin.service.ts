import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import type { AuthUser } from '../auth/auth.types.js';
import { AuditService } from '../audit/audit.service.js';
import type { CategoryDto, CategoryRequestDto, CategoryUpdateDto } from './dto/category-admin.schema.js';

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60) || 'category';

/** Admin: the list of categories customers browse, and new ones vendors asked for. */
@Injectable()
export class CategoriesAdminService {
  constructor(
    private readonly db: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list() {
    const [rows, bookings] = await Promise.all([
      this.db.category.findMany({
        orderBy: { sortOrder: 'asc' },
        select: { id: true, slug: true, name: true, group: true, icon: true, trade: true, shown: true, _count: { select: { services: true, vendors: true } } },
      }),
      this.db.$queryRaw<{ category_id: string; n: number }[]>`
        SELECT s.category_id, count(*)::int AS n FROM bookings b JOIN services s ON s.id = b.service_id GROUP BY s.category_id`,
    ]);
    const perCategory = new Map(bookings.map((b) => [b.category_id, b.n]));
    return rows.map((c) => ({
      slug: c.slug,
      name: c.name,
      group: c.group,
      icon: c.icon,
      trade: c.trade,
      shown: c.shown,
      vendors: c._count.vendors,
      services: c._count.services,
      bookings: perCategory.get(c.id) ?? 0,
    }));
  }

  async create(admin: AuthUser, dto: CategoryDto) {
    await this.nameFree(dto.name);
    let slug = slugify(dto.name);
    if (await this.db.category.count({ where: { slug } })) slug = `${slug}-${Date.now().toString(36)}`;
    const last = await this.db.category.aggregate({ _max: { sortOrder: true } });
    const c = await this.db.$transaction(async (tx) => {
      const created = await tx.category.create({
        data: { slug, name: dto.name, group: dto.group, icon: dto.icon, trade: dto.trade ?? '', shown: false, sortOrder: (last._max.sortOrder ?? 0) + 1 },
      });
      await this.audit.record(admin, { action: 'category.create', targetType: 'category', targetId: created.id, data: { name: dto.name } }, tx);
      return created;
    });
    return { slug: c.slug };
  }

  async update(admin: AuthUser, slug: string, dto: CategoryUpdateDto) {
    const c = await this.db.category.findUnique({ where: { slug }, select: { id: true } });
    if (!c) throw new NotFoundException('Category not found.');
    if (dto.name) await this.nameFree(dto.name, c.id);
    await this.db.$transaction(async (tx) => {
      await tx.category.update({ where: { id: c.id }, data: dto });
      await this.audit.record(admin, { action: 'category.update', targetType: 'category', targetId: c.id, data: dto }, tx);
    });
  }

  /** Names vendors asked for, grouped: how many asked and when last. */
  async requests() {
    const rows = await this.db.categoryRequest.findMany({
      where: { state: { in: ['new', 'contacted'] } },
      orderBy: { createdAt: 'desc' },
      select: { id: true, name: true, createdAt: true },
    });
    const byName = new Map<string, { id: string; name: string; askedBy: number; last: Date }>();
    for (const r of rows) {
      const key = r.name.trim().toLowerCase();
      const g = byName.get(key) ?? { id: r.id, name: r.name.trim(), askedBy: 0, last: r.createdAt };
      g.askedBy += 1;
      byName.set(key, g);
    }
    return [...byName.values()];
  }

  /** Closes every open request with the same name: added, or not something we list. */
  async closeRequest(admin: AuthUser, id: string, dto: CategoryRequestDto) {
    const r = await this.db.categoryRequest.findUnique({ where: { id }, select: { name: true } });
    if (!r) throw new NotFoundException('Request not found.');
    await this.db.$transaction(async (tx) => {
      await tx.categoryRequest.updateMany({
        where: { name: { equals: r.name, mode: 'insensitive' }, state: { in: ['new', 'contacted'] } },
        data: { state: dto.state },
      });
      await this.audit.record(admin, { action: `category_request.${dto.state}`, targetType: 'category_request', targetId: id, data: { name: r.name } }, tx);
    });
  }

  private async nameFree(name: string, except?: string) {
    const taken = await this.db.category.findFirst({
      where: { name: { equals: name, mode: 'insensitive' }, ...(except && { id: { not: except } }) },
      select: { id: true },
    });
    if (taken) throw new ConflictException('A category with this name already exists.');
  }
}
