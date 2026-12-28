import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';
import { shortName } from '../../common/names.js';
import { PrismaService } from '../../database/prisma.service.js';
import { PhotoLinks } from '../../integrations/storage/photo-links.js';
import type { AuthUser } from '../auth/auth.types.js';
import { FilesService } from '../files/files.service.js';
import { LocationsService } from '../locations/locations.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { badgeLabels } from '../vendors/vendors.service.js';
import type { JobPostDto } from './dto/job-post.schema.js';

const MAX_OPEN_POSTS = 5;

export const postInclude = {
  category: { select: { slug: true, name: true } },
  area: { select: { name: true } },
} satisfies Prisma.JobPostInclude;

const offerInclude = {
  vendor: {
    select: {
      slug: true,
      trade: true,
      photoKey: true,
      ratingAvg: true,
      reviewCount: true,
      user: { select: { name: true } },
      badges: { select: { level: true }, orderBy: { level: 'asc' } },
    },
  },
} satisfies Prisma.JobOfferInclude;

type PostRow = Prisma.JobPostGetPayload<{ include: typeof postInclude }>;
type OfferRow = Prisma.JobOfferGetPayload<{ include: typeof offerInclude }>;

/** What both sides see of a post. */
export function postView(p: PostRow, photoUrl: (key: string) => string | null) {
  return {
    id: p.number,
    ref: `P-${p.number}`,
    status: p.status,
    title: p.title,
    category: p.category,
    area: p.area.name,
    whenNeeded: p.whenNeeded,
    budget: p.budget,
    details: p.details,
    photos: p.photoKeys.map(photoUrl),
    createdAt: p.createdAt,
  };
}

/** Job posts a customer has made, and the offers professionals sent. */
@Injectable()
export class JobPostsService {
  constructor(
    private readonly db: PrismaService,
    private readonly files: FilesService,
    private readonly links: PhotoLinks,
    private readonly notifications: NotificationsService,
    private readonly locations: LocationsService,
  ) {}

  private offerView(o: OfferRow) {
    return {
      id: o.id,
      status: o.status,
      message: o.message,
      estimate: o.estimateFrom !== null && o.estimateTo !== null ? [o.estimateFrom, o.estimateTo] : null,
      canStart: o.canStart,
      createdAt: o.createdAt,
      vendor: {
        id: o.vendor.slug,
        name: o.vendor.user.name,
        trade: o.vendor.trade,
        photo: this.links.url(o.vendor.photoKey),
        rating: Math.round(o.vendor.ratingAvg * 10) / 10,
        reviews: o.vendor.reviewCount,
        checks: o.vendor.badges.map((b) => badgeLabels[b.level]).filter((l): l is string => !!l),
      },
    };
  }

  async list(user: AuthUser) {
    const rows = await this.db.jobPost.findMany({
      where: { customerId: user.id },
      include: { ...postInclude, offers: { include: offerInclude, orderBy: { createdAt: 'asc' } } },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((p) => ({ ...postView(p, (k) => this.links.url(k)), offers: p.offers.map((o) => this.offerView(o)) }));
  }

  async get(user: AuthUser, number: number) {
    const post = (await this.list(user)).find((p) => p.id === number);
    if (!post) throw new NotFoundException('This need was not found.');
    return post;
  }

  async create(user: AuthUser, dto: JobPostDto) {
    const [category, open, me] = await Promise.all([
      this.db.category.findFirst({ where: { slug: dto.category, shown: true }, select: { id: true } }),
      this.db.jobPost.count({ where: { customerId: user.id, status: 'open' } }),
      this.db.user.findUnique({ where: { id: user.id }, select: { area: { select: { cityId: true } } } }),
    ]);
    if (!category) throw new BadRequestException(['category: Choose a service from the list.']);
    if (open >= MAX_OPEN_POSTS) throw new ConflictException(`You have ${MAX_OPEN_POSTS} open needs. Close one before posting another.`);
    await this.files.assertOwn(user, dto.photos, 'photos');
    const areaId = await this.locations.areaId(dto.area, me?.area?.cityId, 'area');

    const post = await this.db.jobPost.create({
      data: {
        customerId: user.id,
        categoryId: category.id,
        areaId,
        title: dto.title,
        details: dto.details,
        whenNeeded: dto.whenNeeded,
        budget: dto.budget,
        photoKeys: dto.photos,
      },
      include: { area: { select: { name: true, cityId: true } } },
    });
    await this.tellNearbyVendors(post.title, post.area);
    return this.get(user, post.number);
  }

  /** The customer stops taking offers. */
  async close(user: AuthUser, number: number) {
    const moved = await this.db.jobPost.updateMany({ where: { number, customerId: user.id, status: 'open' }, data: { status: 'closed' } });
    if (!moved.count) await this.notOpen(user, number);
    return this.get(user, number);
  }

  /** Choosing one offer closes the post; the other professionals see they were not chosen. */
  async accept(user: AuthUser, number: number, offerId: string) {
    const post = await this.db.jobPost.findFirst({ where: { number, customerId: user.id }, select: { id: true, status: true, title: true } });
    if (!post) throw new NotFoundException('This need was not found.');
    const offer = await this.db.jobOffer.findFirst({ where: { id: offerId, postId: post.id }, select: { id: true, vendorId: true } });
    if (!offer) throw new NotFoundException('Offer not found.');

    await this.db.$transaction(async (tx) => {
      const moved = await tx.jobPost.updateMany({ where: { id: post.id, status: 'open' }, data: { status: 'hired' } });
      if (!moved.count) throw new ConflictException('This need is closed. You have already chosen, or closed it.');
      await tx.jobOffer.update({ where: { id: offer.id }, data: { status: 'accepted' } });
      await tx.jobOffer.updateMany({ where: { postId: post.id, id: { not: offer.id } }, data: { status: 'not_chosen' } });
    });
    const others = await this.db.jobOffer.findMany({ where: { postId: post.id, id: { not: offer.id } }, select: { vendorId: true } });
    await this.notifications.notify(offer.vendorId, {
      kind: 'offer',
      title: 'You were chosen',
      text: `${shortName(user.name)} chose you for "${post.title}". They will book a visit with you.`,
      link: '/vendor/jobs',
    });
    await this.notifications.notify(others.map((o) => o.vendorId), {
      kind: 'offer',
      title: 'Customer chose someone else',
      text: `"${post.title}" went to another professional. Keep replying to new needs.`,
      link: '/vendor/jobs',
    });
    return this.get(user, number);
  }

  /** Every active vendor in the need's city who wants these alerts, whatever their service. */
  private async tellNearbyVendors(title: string, area: { name: string; cityId: string }) {
    const vendors = await this.db.vendorProfile.findMany({
      where: {
        user: { status: 'active', settings: { alertNearbyJobs: true } },
        OR: [{ area: { cityId: area.cityId } }, { serviceAreas: { some: { area: { cityId: area.cityId } } } }],
      },
      select: { userId: true },
      take: 2000,
    });
    await this.notifications.notify(vendors.map((v) => v.userId), {
      kind: 'offer',
      title: 'New need near you',
      text: `${title} in ${area.name}. Send your price if you can do it.`,
      link: '/vendor/jobs',
    });
  }

  private async notOpen(user: AuthUser, number: number): Promise<never> {
    const exists = await this.db.jobPost.count({ where: { number, customerId: user.id } });
    if (!exists) throw new NotFoundException('This need was not found.');
    throw new ConflictException('This need is already closed.');
  }
}
