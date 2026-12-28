import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../database/prisma.service.js';
import { PhotoLinks } from '../../integrations/storage/photo-links.js';
import type { AuthUser } from '../auth/auth.types.js';
import { FilesService } from '../files/files.service.js';
import type { ServiceDto } from './dto/service.schema.js';

/** How many services each plan can list. Featured has no limit. */
const serviceLimit = { basic: 1, verified: 10 } as const;

/** "Leak repair and pipe fixing" -> "leak-repair-and-pipe-fixing". */
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 70) || 'service';

const select = {
  id: true,
  slug: true,
  title: true,
  description: true,
  includes: true,
  workPlaces: true,
  duration: true,
  priceLevel: true,
  imageKeys: true,
  status: true,
  reviewNote: true,
  updatedAt: true,
  category: { select: { slug: true, name: true } },
} satisfies Prisma.ServiceSelect;

/** A vendor's own services. Every new or changed service goes to our team before it is shown. */
@Injectable()
export class ServicesService {
  constructor(
    private readonly db: PrismaService,
    private readonly files: FilesService,
    private readonly links: PhotoLinks,
  ) {}

  private toView({ imageKeys, ...s }: Prisma.ServiceGetPayload<{ select: typeof select }>) {
    return { ...s, photos: imageKeys.map((key) => ({ key, url: this.links.url(key) })) };
  }

  async list(user: AuthUser) {
    const rows = await this.db.service.findMany({ where: { vendorId: user.id }, orderBy: { createdAt: 'asc' }, select });
    return rows.map((s) => this.toView(s));
  }

  async get(user: AuthUser, id: string) {
    return this.toView(await this.own(user, id));
  }

  async create(user: AuthUser, dto: ServiceDto) {
    const profile = await this.db.vendorProfile.findUnique({ where: { userId: user.id }, select: { plan: true } });
    if (!profile) throw new ConflictException('Fill in your profile first, then add your services.');
    const count = await this.db.service.count({ where: { vendorId: user.id } });
    if (profile.plan === 'basic' && count >= serviceLimit.basic) {
      throw new ConflictException('The free Basic plan has 1 service. Upgrade to Verified or Featured to add more.');
    }
    if (profile.plan === 'verified' && count >= serviceLimit.verified) {
      throw new ConflictException(`The Verified plan has up to ${serviceLimit.verified} services. Upgrade to Featured for unlimited services.`);
    }
    const categoryId = await this.categoryId(dto.category);
    await this.files.assertOwn(user, dto.photos, 'photos');

    const service = await this.db.service.create({
      data: { ...this.fields(dto), vendorId: user.id, categoryId, slug: await this.freeSlug(user.id, dto.title), status: 'under_review' },
      select,
    });
    return this.toView(service);
  }

  /** Any change sends the service back to our team; it is hidden until approved again. */
  async update(user: AuthUser, id: string, dto: ServiceDto) {
    const current = await this.own(user, id);
    const categoryId = await this.categoryId(dto.category);
    await this.files.assertOwn(user, dto.photos, 'photos', current.imageKeys);

    const service = await this.db.service.update({
      where: { id },
      // The team's last note stays, so the next check can see what was asked; approval clears it.
      data: { ...this.fields(dto), categoryId, status: 'under_review' },
      select,
    });
    await this.files.discard(user, current.imageKeys.filter((k) => !dto.photos.includes(k)));
    return this.toView(service);
  }

  /** Hides a live service for a while, for example when the vendor is busy. */
  async pause(user: AuthUser, id: string) {
    return this.move(user, id, 'live', 'paused', 'Only a live service can be paused.');
  }

  async resume(user: AuthUser, id: string) {
    return this.move(user, id, 'paused', 'live', 'Only a paused service can be shown again.');
  }

  /** A service with bookings, quotes or boosts is kept for their records: pause it instead. */
  async remove(user: AuthUser, id: string) {
    const current = await this.own(user, id);
    const used = await this.db.service.findUniqueOrThrow({
      where: { id },
      select: { _count: { select: { bookings: true, quoteRequests: true, boosts: true } } },
    });
    if (used._count.bookings + used._count.quoteRequests + used._count.boosts > 0) {
      throw new ConflictException('Customers have booked or asked about this service, so it cannot be removed. Pause it instead.');
    }
    await this.db.service.delete({ where: { id } });
    // Photos the profile or the portfolio also show stay.
    const [profile, items] = await Promise.all([
      this.db.vendorProfile.findUnique({ where: { userId: user.id }, select: { photoKey: true } }),
      this.db.portfolioItem.findMany({ where: { vendorId: user.id, fileKey: { in: current.imageKeys } }, select: { fileKey: true } }),
    ]);
    const kept = new Set([profile?.photoKey, ...items.map((i) => i.fileKey)]);
    await this.files.discard(user, current.imageKeys.filter((k) => !kept.has(k)));
  }

  private async move(user: AuthUser, id: string, from: 'live' | 'paused', to: 'live' | 'paused', refusal: string) {
    await this.own(user, id);
    const { count } = await this.db.service.updateMany({ where: { id, vendorId: user.id, status: from }, data: { status: to } });
    if (!count) throw new ConflictException(refusal);
    return this.get(user, id);
  }

  /** The vendor's own service; someone else's is "not found", the same as one that doesn't exist. */
  private async own(user: AuthUser, id: string) {
    const service = await this.db.service.findFirst({ where: { id, vendorId: user.id }, select });
    if (!service) throw new NotFoundException('This service was not found.');
    return service;
  }

  private async categoryId(slug: string) {
    // Hidden categories too: a new one stays hidden from customers until vendors join it.
    const category = await this.db.category.findFirst({ where: { slug }, select: { id: true } });
    if (!category) throw new BadRequestException(['category: Choose a service type from the list.']);
    return category.id;
  }

  private fields(dto: ServiceDto) {
    return {
      title: dto.title,
      description: dto.description,
      includes: [...new Set(dto.includes)],
      workPlaces: [...new Set(dto.workPlaces)],
      duration: dto.duration,
      priceLevel: dto.priceLevel,
      imageKeys: dto.photos,
    };
  }

  private async freeSlug(vendorId: string, title: string) {
    const base = slugify(title);
    const taken = new Set(
      (await this.db.service.findMany({ where: { vendorId, slug: { startsWith: base } }, select: { slug: true } })).map((s) => s.slug),
    );
    let slug = base;
    for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
    return slug;
  }
}
