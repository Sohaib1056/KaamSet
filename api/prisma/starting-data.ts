// Places, categories and site settings every KaamSet database starts with.
// Used by the development seed and by setup-live.ts on the live server.
import type { PrismaClient } from '../src/generated/prisma/client.js';

// Approximate area centres in Gujranwala [lat, lng].
export const areas: Record<string, [number, number]> = {
  'Satellite Town': [32.17, 74.188],
  'Model Town': [32.158, 74.183],
  'Peoples Colony': [32.165, 74.17],
  'DC Colony': [32.122, 74.156],
  'Wapda Town': [32.138, 74.165],
  'Civil Lines': [32.153, 74.195],
};

export const categories = [
  ['plumbing', 'Plumbing', 'Home services', 'droplets', 'Plumber'],
  ['electrical', 'Electrical', 'Home services', 'zap', 'Electrician'],
  ['ac-repair', 'AC repair', 'Home services', 'airvent', 'AC technician'],
  ['cleaning', 'Cleaning', 'Cleaning', 'sparkles', 'Home cleaning'],
  ['carpentry', 'Carpentry', 'Construction', 'hammer', 'Carpenter'],
  ['painting', 'Painting', 'Construction', 'paintbrush', 'Painter'],
  ['mechanic', 'Mechanic', 'Automotive', 'car', 'Mechanic'],
  ['it-digital', 'IT and digital', 'IT and digital', 'laptop', 'IT and digital expert'],
  ['beauty', 'Beauty and salon', 'Beauty and care', 'scissors', 'Beautician'],
  ['tutor', 'Tutors', 'Education', 'graduation', 'Tutor'],
  ['events', 'Events', 'Events', 'camera', 'Event services'],
  ['professional', 'Professional', 'Professional', 'briefcase', 'Professional services'],
  ['transport', 'Movers and drivers', 'Transportation', 'truck', 'Mover and driver'],
] as const;

/** Adds the starting places, categories and settings to an empty database. */
export async function addStartingData(db: PrismaClient) {
  const gujranwala = await db.city.create({ data: { name: 'Gujranwala', state: 'live' } });
  for (const name of ['Lahore', 'Sialkot', 'Gujrat']) await db.city.create({ data: { name } });
  const areaId: Record<string, string> = {};
  for (const [name, [lat, lng]] of Object.entries(areas)) {
    const area = await db.area.create({ data: { cityId: gujranwala.id, name } });
    await db.$executeRaw`UPDATE areas SET location = ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography WHERE id = ${area.id}::uuid`;
    areaId[name] = area.id;
  }

  for (const [i, [slug, name, group, icon, trade]] of categories.entries()) {
    await db.category.create({ data: { slug, name, group, icon, trade, sortOrder: i } });
  }

  await db.setting.createMany({
    data: [
      { key: 'contact', value: { phone: '0300 0000000', email: 'support@kaamset.pk' } },
      { key: 'plan_prices', value: { verified: 999, featured: 2499, boost: 500 } },
      { key: 'vendor_signup_open', value: true },
    ],
  });
  return { areaId };
}
