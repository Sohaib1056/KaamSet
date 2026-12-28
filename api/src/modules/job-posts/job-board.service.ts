import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import { shortName } from '../../common/names.js';
import { PrismaService } from '../../database/prisma.service.js';
import { PhotoLinks } from '../../integrations/storage/photo-links.js';
import type { AuthUser } from '../auth/auth.types.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import type { OfferDto } from './dto/job-post.schema.js';
import { postInclude, postView } from './job-posts.service.js';

/**
 * Open jobs near a vendor, in the services they offer: nearest to their shop first. Sending offers
 * is part of the paid plans.
 */
@Injectable()
export class JobBoardService {
  constructor(
    private readonly db: PrismaService,
    private readonly links: PhotoLinks,
    private readonly notifications: NotificationsService,
  ) {}

  async board(user: AuthUser) {
    const profile = await this.db.vendorProfile.findUnique({
      where: { userId: user.id },
      select: {
        plan: true,
        categoryId: true,
        services: { select: { categoryId: true } },
        area: { select: { cityId: true } },
        serviceAreas: { select: { area: { select: { cityId: true } } } },
      },
    });
    if (!profile) return { locked: true, jobs: [] };

    const categoryIds = [...new Set([profile.categoryId, ...profile.services.map((s) => s.categoryId)].filter((id): id is string => !!id))];
    // Every need in the vendor's city (their own area's city and any city they work in), whatever the
    // service: needs in the vendor's own line of work come first.
    const myWork = new Set(categoryIds);
    const cityIds = [...new Set([profile.area.cityId, ...profile.serviceAreas.map((a) => a.area.cityId)])];
    const rows = await this.db.jobPost.findMany({
      where: {
        OR: [
          { status: 'open', area: { cityId: { in: cityIds } } },
          { offers: { some: { vendorId: user.id } } },
        ],
      },
      include: {
        ...postInclude,
        customer: { select: { name: true } },
        offers: { where: { vendorId: user.id } },
        _count: { select: { offers: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    const km = await this.distances(user.id, rows.map((p) => p.id));
    // Nearest first; a job whose distance is unknown goes after, newest first as before.
    const sorted = [...rows].sort(
      (a, b) => Number(myWork.has(b.categoryId)) - Number(myWork.has(a.categoryId)) || (km.get(a.id) ?? Infinity) - (km.get(b.id) ?? Infinity),
    );

    return {
      locked: profile.plan === 'basic',
      jobs: sorted.map((p) => {
        const mine = p.offers[0];
        return {
          ...postView(p, (k) => this.links.url(k)),
          /** From the vendor's shop pin (or their home area) to the centre of the job's area. */
          distanceKm: km.has(p.id) ? Math.round(km.get(p.id)! * 10) / 10 : null,
          customer: shortName(p.customer.name),
          /** In a category the vendor offers. */
          myWork: myWork.has(p.categoryId),
          offers: p._count.offers,
          myOffer: mine
            ? {
                message: mine.message,
                estimate: mine.estimateFrom !== null && mine.estimateTo !== null ? [mine.estimateFrom, mine.estimateTo] : null,
                canStart: mine.canStart,
                status: mine.status,
                createdAt: mine.createdAt,
              }
            : null,
        };
      }),
    };
  }

  /**
   * Kilometres from the vendor to each job, by job id. The job side is its area's centre, never the
   * customer's own home pin, which stays private. Jobs or vendors without a point are left out.
   */
  private async distances(vendorId: string, postIds: string[]) {
    if (!postIds.length) return new Map<string, number>();
    const rows = await this.db.$queryRaw<{ id: string; meters: number }[]>`
      SELECT p.id, ST_Distance(a.location, base.point) AS meters
      FROM job_posts p
      JOIN areas a ON a.id = p.area_id,
           (SELECT COALESCE(v.location, va.location) AS point
            FROM vendor_profiles v JOIN areas va ON va.id = v.area_id
            WHERE v.user_id = ${vendorId}::uuid) base
      WHERE p.id = ANY(${postIds}::uuid[]) AND a.location IS NOT NULL AND base.point IS NOT NULL`;
    return new Map(rows.map((r) => [r.id, Number(r.meters) / 1000]));
  }

  async offer(user: AuthUser, number: number, dto: OfferDto) {
    const profile = await this.db.vendorProfile.findUnique({ where: { userId: user.id }, select: { plan: true } });
    if (!profile) throw new ConflictException('Fill in your profile first.');
    if (profile.plan === 'basic') throw new ForbiddenException("Sending offers is part of the Verified plan. Upgrade to reply to customers' needs.");
    const post = await this.db.jobPost.findUnique({ where: { number }, select: { id: true, status: true, title: true, customerId: true } });
    if (!post) throw new NotFoundException('This need was not found.');
    if (post.status !== 'open') throw new ConflictException('This need is no longer taking offers.');

    try {
      await this.db.jobOffer.create({
        data: { postId: post.id, vendorId: user.id, message: dto.message, estimateFrom: dto.estimateFrom, estimateTo: dto.estimateTo, canStart: dto.canStart },
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') throw new ConflictException('You already sent an offer for this need.');
      throw e;
    }
    await this.notifications.notify(post.customerId, {
      kind: 'offer',
      title: 'A professional replied',
      text: `${user.name} sent a price for "${post.title}".`,
      link: `/dashboard/jobs/${number}`,
    });
    return (await this.board(user)).jobs.find((j) => j.id === number);
  }
}
