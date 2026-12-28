import type { Prisma } from '../../generated/prisma/client.js';

/** Keeps the rating on the profile in step with the reviews people can see. */
export async function refreshRating(tx: Prisma.TransactionClient, vendorId: string) {
  const agg = await tx.review.aggregate({ where: { vendorId, state: { not: 'hidden' } }, _avg: { rating: true }, _count: true });
  await tx.vendorProfile.update({
    where: { userId: vendorId },
    data: { ratingAvg: Math.round((agg._avg.rating ?? 0) * 10) / 10, reviewCount: agg._count },
  });
}
