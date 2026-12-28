import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/database/prisma.service.js';
import { setupApp } from '../src/setup.js';

// Runs against the local database (cities, areas and categories from the seed).
// Every vendor it makes uses this domain and is deleted afterwards.
const DOMAIN = '@vendors-e2e.test';
const run = Date.now().toString(36);

describe('Public vendor pages (e2e)', () => {
  let app: INestApplication;
  let db: PrismaService;
  const api = () => request(app.getHttpServer());

  /** A vendor in an area, with one service in the given state. */
  async function makeVendor(name: string, area: string, serviceStatus: 'live' | 'under_review', status: 'active' | 'suspended' = 'active') {
    const areaRow = await db.area.findFirstOrThrow({ where: { name: area } });
    const category = await db.category.findUniqueOrThrow({ where: { slug: 'plumbing' } });
    const slug = `${name.toLowerCase().replace(/\s+/g, '-')}-${run}`;
    await db.user.create({
      data: {
        name,
        email: `${slug}${DOMAIN}`,
        role: 'vendor',
        status,
        passwordHash: 'not-used',
        vendor: {
          create: {
            slug,
            trade: 'Plumber',
            areaId: areaRow.id,
            services: {
              create: { slug: 'pipe-fixing', title: 'Pipe fixing', description: 'Fix pipes.', duration: '1 hour', categoryId: category.id, status: serviceStatus },
            },
          },
        },
      },
    });
    return slug;
  }

  let live: string, reviewOnly: string, suspended: string, farAway: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    setupApp(app);
    await app.init();
    db = app.get(PrismaService);

    live = await makeVendor('Live Plumber', 'Satellite Town', 'live');
    reviewOnly = await makeVendor('Waiting Plumber', 'Satellite Town', 'under_review');
    suspended = await makeVendor('Stopped Plumber', 'Satellite Town', 'live', 'suspended');
    farAway = await makeVendor('Far Plumber', 'DC Colony', 'live');
  });

  afterAll(async () => {
    await db.user.deleteMany({ where: { email: { endsWith: DOMAIN } } });
    await app.close();
  });

  it('lists only vendors with a live service and an active account', async () => {
    const res = await api().get('/api/v1/vendors?category=plumbing').expect(200);
    const ids = (res.body as { id: string }[]).map((v) => v.id);
    expect(ids).toEqual(expect.arrayContaining([live, farAway]));
    expect(ids).not.toContain(reviewOnly);
    expect(ids).not.toContain(suspended);
  });

  it('sorts nearest first and leaves out vendors past the radius', async () => {
    // Satellite Town centre; DC Colony is about 6 km away.
    const res = await api().get('/api/v1/vendors?category=plumbing&lat=32.17&lng=74.188&radiusKm=3').expect(200);
    const list = res.body as { id: string; distanceKm: number }[];
    expect(list.map((v) => v.id)).toContain(live);
    expect(list.map((v) => v.id)).not.toContain(farAway);
    const distances = list.map((v) => v.distanceKm);
    expect(distances).toEqual(list.map((v) => v.distanceKm).sort((a, b) => a - b));
  });

  it('asks for lat and lng together', async () => {
    const res = await api().get('/api/v1/vendors?lat=32.17').expect(400);
    expect(res.body.error.fields).toHaveProperty('lat');
  });

  it('shows a public profile and hides vendors that are not public', async () => {
    const res = await api().get(`/api/v1/vendors/${live}`).expect(200);
    expect(res.body).toMatchObject({ id: live, name: 'Live Plumber', services: [{ id: 'pipe-fixing', title: 'Pipe fixing' }] });
    expect(JSON.stringify(res.body)).not.toContain(DOMAIN); // no email on a public profile

    await api().get(`/api/v1/vendors/${reviewOnly}`).expect(404);
    await api().get(`/api/v1/vendors/${suspended}`).expect(404);
  });

  it('serves categories and cities without signing in', async () => {
    const categories = await api().get('/api/v1/categories').expect(200);
    expect(categories.body).toEqual(expect.arrayContaining([expect.objectContaining({ slug: 'plumbing', vendors: expect.any(Number) })]));
    const cities = await api().get('/api/v1/cities').expect(200);
    expect(cities.body).toEqual(expect.arrayContaining([expect.objectContaining({ name: 'Gujranwala', live: true })]));
  });
});
