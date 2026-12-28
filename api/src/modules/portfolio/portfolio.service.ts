import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../database/prisma.service.js';
import { PhotoLinks } from '../../integrations/storage/photo-links.js';
import type { AuthUser } from '../auth/auth.types.js';
import { FilesService } from '../files/files.service.js';
import type { AddPortfolioDto, EditPortfolioDto } from './dto/portfolio.schema.js';

const MAX_ITEMS = 30;

const select = {
  id: true,
  fileKey: true,
  kind: true,
  caption: true,
  createdAt: true,
  service: { select: { id: true, title: true } },
} satisfies Prisma.PortfolioItemSelect;

/**
 * Photos and videos of past work, a paid-plan feature: only Verified and Featured vendors add them,
 * and the public profile shows them only while the plan is active. Anyone may still edit or remove theirs.
 */
@Injectable()
export class PortfolioService {
  constructor(
    private readonly db: PrismaService,
    private readonly files: FilesService,
    private readonly links: PhotoLinks,
  ) {}

  private toView({ fileKey, ...p }: Prisma.PortfolioItemGetPayload<{ select: typeof select }>) {
    return { ...p, key: fileKey, url: this.links.url(fileKey) };
  }

  async list(user: AuthUser) {
    const rows = await this.db.portfolioItem.findMany({ where: { vendorId: user.id }, orderBy: { createdAt: 'desc' }, select });
    return rows.map((p) => this.toView(p));
  }

  async add(user: AuthUser, dto: AddPortfolioDto) {
    const profile = await this.db.vendorProfile.findUnique({ where: { userId: user.id }, select: { plan: true } });
    if (!profile) throw new ConflictException('Fill in your profile first, then add photos of your work.');
    if (profile.plan === 'basic') throw new ForbiddenException('Showing photos of your work is part of the Verified plan. Upgrade to add them.');
    if ((await this.db.portfolioItem.count({ where: { vendorId: user.id } })) >= MAX_ITEMS) {
      throw new ConflictException(`You can show up to ${MAX_ITEMS} photos and videos. Remove one to add another.`);
    }
    await this.files.assertOwn(user, [dto.file], 'file');
    // One file, one place: otherwise deleting it here would remove a photo still used elsewhere.
    if (await this.inUse(user, dto.file)) throw new BadRequestException(['file: This photo is already used. Upload it again.']);
    await this.assertOwnService(user, dto.serviceId);

    const item = await this.db.portfolioItem.create({
      data: { vendorId: user.id, fileKey: dto.file, kind: /\.(mp4|webm)$/.test(dto.file) ? 'video' : 'photo', caption: dto.caption, serviceId: dto.serviceId },
      select,
    });
    return this.toView(item);
  }

  async edit(user: AuthUser, id: string, dto: EditPortfolioDto) {
    await this.own(user, id);
    await this.assertOwnService(user, dto.serviceId);
    return this.toView(await this.db.portfolioItem.update({ where: { id }, data: { caption: dto.caption, serviceId: dto.serviceId }, select }));
  }

  async remove(user: AuthUser, id: string) {
    const item = await this.own(user, id);
    await this.db.portfolioItem.delete({ where: { id } });
    if (!(await this.inUse(user, item.fileKey))) await this.files.discard(user, [item.fileKey]);
  }

  /** Whether the vendor's profile photo, a service or a portfolio item already uses this file. */
  private async inUse(user: AuthUser, key: string) {
    const [profile, service, item] = await Promise.all([
      this.db.vendorProfile.count({ where: { userId: user.id, photoKey: key } }),
      this.db.service.count({ where: { vendorId: user.id, imageKeys: { has: key } } }),
      this.db.portfolioItem.count({ where: { vendorId: user.id, fileKey: key } }),
    ]);
    return profile + service + item > 0;
  }

  private async own(user: AuthUser, id: string) {
    const item = await this.db.portfolioItem.findFirst({ where: { id, vendorId: user.id }, select });
    if (!item) throw new NotFoundException('This photo was not found.');
    return item;
  }

  private async assertOwnService(user: AuthUser, serviceId: string | null) {
    if (serviceId && !(await this.db.service.count({ where: { id: serviceId, vendorId: user.id } }))) {
      throw new BadRequestException(['serviceId: Choose one of your services.']);
    }
  }
}
