import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../database/prisma.service.js';
import { shortName } from '../../common/names.js';
import type { AuthUser } from '../auth/auth.types.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import type { ReplyDto, ReportDto, ReviewDto } from './dto/review.schema.js';
import { refreshRating } from './rating.js';

const reviewInclude = {
  customer: { select: { name: true } },
  booking: { select: { number: true, service: { select: { title: true } } } },
} satisfies Prisma.ReviewInclude;

type ReviewRow = Prisma.ReviewGetPayload<{ include: typeof reviewInclude }>;

/** A review as its vendor sees it. */
const vendorView = (r: ReviewRow) => ({
  id: r.id,
  job: r.booking.number,
  customer: shortName(r.customer.name),
  service: r.booking.service.title,
  rating: r.rating,
  text: r.text,
  reply: r.vendorReply,
  reported: r.state === 'reported',
  createdAt: r.createdAt,
});

/** Customers review finished jobs; vendors reply or ask the team to check a review. */
@Injectable()
export class ReviewsService {
  constructor(
    private readonly db: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  async create(user: AuthUser, number: number, dto: ReviewDto) {
    const booking = await this.db.booking.findFirst({
      where: { number, customerId: user.id },
      select: { id: true, status: true, vendorId: true, review: { select: { id: true } }, service: { select: { title: true } } },
    });
    if (!booking) throw new NotFoundException('Booking not found.');
    if (booking.status !== 'completed') throw new ConflictException('You can review a job once it is done.');
    if (booking.review) throw new ConflictException('You already reviewed this job.');

    await this.db
      .$transaction(async (tx) => {
        await tx.review.create({ data: { bookingId: booking.id, customerId: user.id, vendorId: booking.vendorId, rating: dto.rating, text: dto.text } });
        await refreshRating(tx, booking.vendorId);
      })
      .catch((e: unknown) => {
        // Two reviews sent at once: the unique booking_id keeps only the first.
        if ((e as { code?: string }).code === 'P2002') throw new ConflictException('You already reviewed this job.');
        throw e;
      });

    await this.notifications.notify(booking.vendorId, {
      kind: 'review',
      title: 'New review',
      text: `${shortName(user.name)} gave you ${dto.rating} star${dto.rating === 1 ? '' : 's'} for ${booking.service.title}. Reply to thank them.`,
      link: '/vendor/reviews',
    });
    return { rating: dto.rating, text: dto.text, reply: null };
  }

  async vendorList(user: AuthUser) {
    const rows = await this.db.review.findMany({ where: { vendorId: user.id, state: { not: 'hidden' } }, include: reviewInclude, orderBy: { createdAt: 'desc' } });
    return rows.map(vendorView);
  }

  async reply(user: AuthUser, id: string, dto: ReplyDto) {
    const review = await this.find(user, id);
    const saved = await this.db.review.update({ where: { id: review.id }, data: { vendorReply: dto.text, repliedAt: new Date() }, include: reviewInclude });
    if (!review.vendorReply) {
      await this.notifications.notify(review.customerId, {
        kind: 'review',
        title: 'Reply to your review',
        text: `The professional replied to your review of ${review.booking.service.title}.`,
        link: `/dashboard/bookings/${review.booking.number}#review`,
      });
    }
    return vendorView(saved);
  }

  async report(user: AuthUser, id: string, dto: ReportDto) {
    const review = await this.find(user, id);
    const reason = dto.note ? `${dto.reason}: ${dto.note}` : dto.reason;
    const moved = await this.db.review.updateMany({ where: { id: review.id, state: 'live' }, data: { state: 'reported', reportReason: reason } });
    if (!moved.count) throw new ConflictException('You already asked our team to check this review.');
    return vendorView(await this.db.review.findUniqueOrThrow({ where: { id: review.id }, include: reviewInclude }));
  }

  private async find(user: AuthUser, id: string) {
    const review = await this.db.review.findFirst({ where: { id, vendorId: user.id, state: { not: 'hidden' } }, include: reviewInclude });
    if (!review) throw new NotFoundException('Review not found.');
    return review;
  }
}
