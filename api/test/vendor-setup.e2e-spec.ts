import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PasswordHasher } from '@nestjs/authentication';
import { InMemoryDisk, STORAGE_MODULE_OPTIONS } from '@nestjs/storage';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/database/prisma.service.js';
import { RemindersService } from '../src/modules/reminders/reminders.service.js';
import { setupApp } from '../src/setup.js';

// Runs against the local database with files kept in memory.
// Every account it makes uses this domain and is deleted afterwards.
const DOMAIN = '@vendor-setup-e2e.test';
const ORIGIN = 'http://localhost:3000';
const run = Date.now().toString(36);

/** The smallest valid PNG: storage checks a file's first bytes, not its name. */
const PNG = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d4944415478da63f8cfc0f01f0005000201a5b5a48b0000000049454e44ae426082',
  'hex',
);
const PDF = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF');

describe('Vendor setup: profile, services, portfolio, verification and plan (e2e)', () => {
  let app: INestApplication;
  let db: PrismaService;
  const photos = new InMemoryDisk();
  const documents = new InMemoryDisk();
  let vendor: string; // session cookie
  let customer: string;
  let vendorId: string;

  const http = () => request(app.getHttpServer());
  const as = (cookie: string, method: 'get' | 'post' | 'put' | 'patch' | 'delete', path: string) =>
    http()[method](`/api/v1${path}`).set('Origin', ORIGIN).set('Cookie', cookie);
  const upload = (cookie: string, body: Buffer = PNG, name = 'work.png') => as(cookie, 'post', '/files').attach('file', body, name);

  async function register(role: 'vendor' | 'customer', name: string) {
    const phone = `039${String(Date.now() + Math.floor(Math.random() * 1e6)).slice(-8)}`;
    const res = await http()
      .post('/api/v1/auth/register')
      .set('Origin', ORIGIN)
      .send({ role, name, email: `${role}.${run}${DOMAIN}`, phone, password: 'Start1234' })
      .expect(201);
    const cookie = [res.headers['set-cookie'] ?? []].flat().find((c) => c.includes('sid='))!.split(';')[0]!;
    return { cookie, id: res.body.user.id as string };
  }

  const profile = (photo: string | null) => ({
    name: 'Bilal Test',
    business: '',
    category: 'plumbing',
    experienceYears: 5,
    about: 'I fix leaks and fit taps and pipes in homes across the city.',
    whatsapp: '0300 1234567',
    areas: ['Model Town', 'Satellite Town'],
    workDays: ['Mon', 'Tue', 'Wed'],
    opensAt: '09:00',
    closesAt: '18:00',
    visitTimes: ['09:00', '11:00', '13:00'],
    photo,
    takingWork: true,
  });
  const service = (photos: string[]) => ({
    title: 'Kitchen tap fitting',
    category: 'plumbing',
    description: 'New kitchen and bathroom taps fitted, old ones removed, and every joint checked for leaks.',
    includes: ['Old tap removal', 'New tap fitting'],
    workPlaces: ['home'],
    duration: '1 to 2 hours',
    priceLevel: 'budget',
    photos,
  });

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PasswordHasher)
      .useValue(new PasswordHasher({ logN: 10 }))
      .overrideProvider(STORAGE_MODULE_OPTIONS)
      .useValue({ default: 'private', disks: { photos, private: documents } })
      .compile();
    app = moduleRef.createNestApplication();
    setupApp(app);
    await app.init();
    db = app.get(PrismaService);

    ({ cookie: vendor, id: vendorId } = await register('vendor', 'Bilal Test'));
    ({ cookie: customer } = await register('customer', 'Kiran Test'));
  });

  afterAll(async () => {
    await db.user.deleteMany({ where: { email: { endsWith: DOMAIN } } });
    await db.area.deleteMany({ where: { name: { startsWith: 'Test Colony ' }, vendors: { none: {} }, serviceAreas: { none: {} } } });
    await app.close();
  });

  it('checks what a file really is, and files it under the person who sent it', async () => {
    await http().post('/api/v1/files').set('Origin', ORIGIN).attach('file', PNG, 'work.png').expect(401);
    expect((await upload(customer).expect(201)).body.key).toMatch(/^customers\//);
    await upload(vendor, Buffer.from('not an image'), 'fake.png').expect(415);

    const res = await upload(vendor).expect(201);
    expect(res.body.key).toMatch(new RegExp(`^vendors/${vendorId}/[0-9a-f-]+\\.png$`));
    expect(await photos.exists(res.body.key)).toBe(true);
  });

  it('asks for a profile before services, then saves the profile', async () => {
    const empty = await as(vendor, 'get', '/vendor/profile').expect(200);
    expect(empty.body).toMatchObject({ complete: false, name: 'Bilal Test', areas: [] });
    await as(vendor, 'post', '/vendor/services').send(service(['x'])).expect(409);

    const first = (await upload(vendor).expect(201)).body.key as string;
    const saved = await as(vendor, 'put', '/vendor/profile').send(profile(first)).expect(200);
    expect(saved.body).toMatchObject({ complete: true, whatsapp: '03001234567', areas: ['Model Town', 'Satellite Town'], photo: { key: first } });
    expect(saved.body.slug).toMatch(/^bilal-test/);

    // A new photo replaces the old one, which is deleted.
    const second = (await upload(vendor).expect(201)).body.key as string;
    await as(vendor, 'put', '/vendor/profile').send(profile(second)).expect(200);
    expect(await photos.exists(first)).toBe(false);
  });

  it('keeps business details for businesses only, and shows them on the public profile', async () => {
    const base = (await as(vendor, 'get', '/vendor/profile').expect(200)).body;
    const body = { ...profile(base.photo.key), business: 'Bilal Plumbing' };
    const missing = await as(vendor, 'put', '/vendor/profile').send(body).expect(400);
    expect(Object.keys(missing.body.error.fields)).toEqual(expect.arrayContaining(['teamSize', 'businessPlace']));

    const saved = await as(vendor, 'put', '/vendor/profile').send({ ...body, teamSize: '6-10', businessPlace: 'shop', registered: true }).expect(200);
    expect(saved.body).toMatchObject({ business: 'Bilal Plumbing', teamSize: '6-10', businessPlace: 'shop', registered: true });

    // Back to working alone: the business details go.
    const alone = await as(vendor, 'put', '/vendor/profile').send({ ...profile(base.photo.key), teamSize: '6-10', businessPlace: 'shop', registered: true }).expect(200);
    expect(alone.body).toMatchObject({ business: null, teamSize: null, businessPlace: null, registered: false });
  });

  it('lets a vendor type an area that is not on the list yet', async () => {
    const run = Date.now();
    const res = await as(vendor, 'put', '/vendor/profile')
      .send({ ...profile(null), areas: [`  test   colony ${run} `], location: { lat: 32.1612, lng: 74.1883 } })
      .expect(200);
    expect(res.body.location).toEqual({ lat: 32.1612, lng: 74.1883 });
    expect(res.body.areas).toEqual([`Test Colony ${run}`]);
    // A new name is tidied and added to the city; a listed one is matched whatever the case.
    expect(await db.area.count({ where: { name: `Test Colony ${run}`, city: { name: 'Gujranwala' } } })).toBe(1);
    const both = await as(vendor, 'put', '/vendor/profile').send({ ...profile(null), areas: ['model town', `test colony ${run}`] }).expect(200);
    expect(both.body.areas).toEqual([`Test Colony ${run}`, 'Model Town']); // the home area stays first
    // The new home area had no centre: the vendor's pin became it, so near-me search finds the area.
    const [centre] = await db.$queryRaw<{ set: boolean }[]>`SELECT location IS NOT NULL AS set FROM areas WHERE name = ${`Test Colony ${run}`}`;
    expect(centre?.set).toBe(true);
    const outside = await as(vendor, 'put', '/vendor/profile').send({ ...profile(null), location: { lat: 51.5, lng: -0.12 } }).expect(400);
    expect(outside.body.error.fields).toHaveProperty('location.lat');

    const bad = await as(vendor, 'put', '/vendor/profile').send({ ...profile(null), areas: ['<script>'] }).expect(400);
    expect(bad.body.error.fields).toHaveProperty('areas.0');
    // Leaving the pin out keeps it; null removes it.
    expect((await as(vendor, 'put', '/vendor/profile').send(profile(null)).expect(200)).body.location).not.toBeNull();
    expect((await as(vendor, 'put', '/vendor/profile').send({ ...profile(null), location: null }).expect(200)).body.location).toBeNull();
  });

  it('lets a customer keep a profile with a typed home area', async () => {
    const n = Date.now();
    const empty = await as(customer, 'get', '/customer/profile').expect(200);
    expect(empty.body).toMatchObject({ area: null, alerts: { booking: true, chat: true, offers: true } });
    await as(vendor, 'get', '/customer/profile').expect(403);

    const saved = await as(customer, 'put', '/customer/profile')
      .send({ name: 'Sana Test', area: `test colony ${n}`, alerts: { booking: true, chat: false, offers: true } })
      .expect(200);
    expect(saved.body).toMatchObject({ name: 'Sana Test', area: `Test Colony ${n}`, alerts: { chat: false } });
    const listed = await as(customer, 'put', '/customer/profile').send({ ...saved.body, area: 'SATELLITE town' }).expect(200);
    expect(listed.body.area).toBe('Satellite Town');
    const kept = await as(customer, 'put', '/customer/profile').send({ name: 'Sana Test', alerts: listed.body.alerts }).expect(200);
    expect(kept.body.area).toBe('Satellite Town'); // left out: unchanged

    // The home pin is the customer's own: saved, and found nearest-first by search.
    const home = await as(customer, 'put', '/customer/profile').send({ ...listed.body, location: { lat: 32.17, lng: 74.188 } }).expect(200);
    expect(home.body.location).toEqual({ lat: 32.17, lng: 74.188 });
    await http().get('/api/v1/vendors?lat=32.17&lng=74.188&radiusKm=5&sort=best').expect(200);
  });

  it('saves the vendor settings, and turns a paused vendor back on when the pause ends', async () => {
    const alerts = { requests: true, messages: false, jobs: true, reviews: false };
    const paused = await as(vendor, 'put', '/vendor/settings').send({ takingWork: false, backOn: 'tomorrow', alerts }).expect(200);
    expect(paused.body).toMatchObject({ takingWork: false, alerts });
    expect(new Date(paused.body.backToWorkAt).getTime()).toBeGreaterThan(Date.now() + 23 * 3600_000);
    expect((await as(vendor, 'get', '/vendor/settings').expect(200)).body).toEqual(paused.body);
    // Saving other settings keeps the date already set.
    const kept = await as(vendor, 'put', '/vendor/settings').send({ takingWork: false, backOn: 'keep', alerts }).expect(200);
    expect(kept.body.backToWorkAt).toBe(paused.body.backToWorkAt);
    expect(await db.userSettings.findUnique({ where: { userId: vendorId } })).toMatchObject({ alertMessages: false, alertReviews: false });

    // The pause ends: the reminders job turns new work back on.
    await app.get(RemindersService).backToWork(new Date(Date.now() + 25 * 3600_000));
    expect((await as(vendor, 'get', '/vendor/settings').expect(200)).body).toMatchObject({ takingWork: true, backToWorkAt: null });

    // Paused with no end, then turned on by hand.
    const manual = await as(vendor, 'put', '/vendor/settings').send({ takingWork: false, backOn: 'manual', alerts }).expect(200);
    expect(manual.body.backToWorkAt).toBeNull();
    await as(vendor, 'put', '/vendor/settings').send({ takingWork: true, alerts: { requests: true, messages: true, jobs: true, reviews: true } }).expect(200);
  });

  it('takes the mobile check badge away when a checked vendor changes their number', async () => {
    await db.vendorBadge.create({ data: { vendorId, level: 1 } });
    const request = await db.verificationRequest.create({ data: { vendorId, level: 1, status: 'approved' } });
    const phone = `0398${String(Date.now()).slice(-7)}`;
    const res = await as(vendor, 'post', '/auth/phone').send({ phone, current: 'Start1234' }).expect(200);
    expect(res.body).toEqual({ phone, recheck: true });
    expect(await db.vendorBadge.count({ where: { vendorId, level: 1 } })).toBe(0);
    expect((await db.verificationRequest.findUniqueOrThrow({ where: { id: request.id } })).status).toBe('rejected');
    await db.verificationRequest.delete({ where: { id: request.id } });
  });

  it('keeps visits inside working hours', async () => {
    const res = await as(vendor, 'put', '/vendor/profile').send({ ...profile(null), visitTimes: ['17:00'] }).expect(400);
    expect(res.body.error.fields).toHaveProperty('visitTimes');
  });

  it('lets the vendor choose how long a visit takes, and fits visits to it', async () => {
    const photo = (await as(vendor, 'get', '/vendor/profile').expect(200)).body.photo?.key ?? null;
    // A 4-hour visit starting at 15:00 would end after closing (18:00).
    const late = await as(vendor, 'put', '/vendor/profile').send({ ...profile(photo), visitHours: 4, visitTimes: ['15:00'] }).expect(400);
    expect(late.body.error.fields).toHaveProperty('visitTimes');
    await as(vendor, 'put', '/vendor/profile').send({ ...profile(photo), visitHours: 5 }).expect(400);

    const saved = await as(vendor, 'put', '/vendor/profile').send({ ...profile(photo), visitHours: 1, visitTimes: ['17:00'] }).expect(200);
    expect(saved.body).toMatchObject({ visitHours: 1, visitTimes: ['17:00'] });
    expect(saved.body.possibleVisitTimes.at(-1)).toBe('17:00');
    expect((await db.vendorProfile.findUniqueOrThrow({ where: { userId: vendorId } })).visitHours).toBe(1);

    await as(vendor, 'put', '/vendor/profile').send(profile(photo)).expect(200); // back to 2 hours for the other tests
  });

  it('refuses photos that are not the vendor\'s own uploads', async () => {
    const res = await as(vendor, 'put', '/vendor/profile').send(profile('vendors/someone-else/photo.png')).expect(400);
    expect(res.body.error.fields).toHaveProperty('photo');
  });

  it('sends services for review and shows them only once approved', async () => {
    const photo = (await upload(vendor).expect(201)).body.key as string;
    const created = await as(vendor, 'post', '/vendor/services').send(service([photo])).expect(201);
    expect(created.body).toMatchObject({ status: 'under_review', slug: 'kitchen-tap-fitting', category: { slug: 'plumbing' } });
    const id = created.body.id as string;
    const slug = (await as(vendor, 'get', '/vendor/profile')).body.slug as string;

    // The free Basic plan has one service.
    const second = await as(vendor, 'post', '/vendor/services').send({ ...service([photo]), title: 'Geyser fitting' }).expect(409);
    expect(second.body.error.message).toContain('Basic plan has 1 service');

    // Verified lists up to 10 services; Featured has no limit.
    const { id: _id, slug: _slug, createdAt: _c, updatedAt: _u, ...row } = await db.service.findUniqueOrThrow({ where: { id } });
    await db.service.createMany({ data: Array.from({ length: 9 }, (_, i) => ({ ...row, slug: `extra-${i}`, imageKeys: [] })) });
    await db.vendorProfile.update({ where: { userId: vendorId }, data: { plan: 'verified' } });
    const eleventh = await as(vendor, 'post', '/vendor/services').send({ ...service([photo]), title: 'Geyser fitting' }).expect(409);
    expect(eleventh.body.error.message).toContain('up to 10 services');
    await db.vendorProfile.update({ where: { userId: vendorId }, data: { plan: 'featured' } });
    await as(vendor, 'post', '/vendor/services').send({ ...service([photo]), title: 'Geyser fitting' }).expect(201);
    await db.service.deleteMany({ where: { vendorId, id: { not: id } } });
    await db.vendorProfile.update({ where: { userId: vendorId }, data: { plan: 'basic' } });

    await http().get(`/api/v1/vendors/${slug}`).expect(404); // nothing live yet
    await as(vendor, 'post', `/vendor/services/${id}/pause`).expect(409);

    // Our team approves it (admin screens come later).
    await db.service.update({ where: { id }, data: { status: 'live' } });
    const pub = await http().get(`/api/v1/vendors/${slug}`).expect(200);
    expect(pub.body).toMatchObject({ trade: 'Plumber', workDays: 'Mon to Wed, 9 AM to 6 PM', services: [{ id: 'kitchen-tap-fitting' }] });

    // Any edit sends it back for review, and a removed photo is deleted.
    const next = (await upload(vendor).expect(201)).body.key as string;
    const edited = await as(vendor, 'put', `/vendor/services/${id}`).send({ ...service([next]), title: 'Kitchen and bathroom tap fitting' }).expect(200);
    expect(edited.body.status).toBe('under_review');
    expect(await photos.exists(photo)).toBe(false);

    // Another vendor's service is not found.
    await as(customer, 'get', `/vendor/services/${id}`).expect(403);
    await as(vendor, 'delete', `/vendor/services/01a2a709-0000-7000-8000-000000000000`).expect(404);
    await as(vendor, 'delete', `/vendor/services/${id}`).expect(204);
    expect(await photos.exists(next)).toBe(false);
  });

  it('keeps the portfolio for paid plans, then adds and removes photos', async () => {
    const key = (await upload(vendor).expect(201)).body.key as string;
    const basic = await as(vendor, 'post', '/vendor/portfolio').send({ file: key, caption: '' }).expect(403);
    expect(basic.body.error.message).toContain('Verified plan');

    await db.vendorProfile.update({ where: { userId: vendorId }, data: { plan: 'verified' } });
    const item = await as(vendor, 'post', '/vendor/portfolio').send({ file: key, caption: 'Bathroom fitted last week' }).expect(201);
    expect(item.body).toMatchObject({ kind: 'photo', caption: 'Bathroom fitted last week', service: null });
    await as(vendor, 'post', '/vendor/portfolio').send({ file: key }).expect(400); // the same file twice
    // A photo the profile uses can't be added: deleting it here would remove it from the profile.
    const profile = await db.vendorProfile.findUniqueOrThrow({ where: { userId: vendorId }, select: { photoKey: true } });
    if (profile.photoKey) await as(vendor, 'post', '/vendor/portfolio').send({ file: profile.photoKey }).expect(400);

    await as(vendor, 'delete', `/vendor/portfolio/${item.body.id}`).expect(204);
    expect(await photos.exists(key)).toBe(false);
    await db.vendorProfile.update({ where: { userId: vendorId }, data: { plan: 'basic' } });
  });

  it('opens verification on a paid plan, takes each document in its place, and keeps documents private', async () => {
    const send = (level: number, docs: [string, string][], note?: string) => {
      let req = as(vendor, 'post', `/vendor/verification/${level}`);
      for (const [label, name] of docs) req = req.attach('files', PDF, name).field('labels', label);
      return note ? req.field('note', note) : req;
    };
    const identity: [string, string][] = [['CNIC front', 'front.pdf'], ['CNIC back', 'back.pdf'], ['Photo of your face', 'face.pdf']];

    const locked = await send(2, identity).expect(403);
    expect(locked.body.error.message).toContain('Verified plan');
    expect(documents.keys()).toEqual([]); // the refused documents were not kept

    await db.vendorProfile.update({ where: { userId: vendorId }, data: { plan: 'verified' } });
    const missing = await send(2, identity.slice(0, 2)).expect(400);
    expect(missing.body.error.message).toContain('Photo of your face');
    await send(2, [['CNIC front', 'a.pdf'], ['CNIC front', 'b.pdf']]).expect(400); // the same place twice
    expect(documents.keys()).toEqual([]);

    const sent = await send(2, identity).expect(200);
    const level2 = sent.body.levels[1];
    expect(level2).toMatchObject({ level: 2, state: 'submitted' });
    expect(level2.files.map((x: { label: string }) => x.label)).toEqual(['CNIC front', 'CNIC back', 'Photo of your face']);
    expect(documents.keys()).toHaveLength(3);

    // The vendor can open their own document again; nobody else can.
    const own = await as(vendor, 'get', `/vendor/verification/files/${level2.files[0].id}`).expect(200);
    expect(own.headers['cache-control']).toContain('no-store');
    const otherRes = await http()
      .post('/api/v1/auth/register')
      .set('Origin', ORIGIN)
      .send({ role: 'vendor', name: 'Other Vendor', email: `other.${run}${DOMAIN}`, phone: `039${String(Date.now()).slice(-8)}`, password: 'Start1234' })
      .expect(201);
    const other = [otherRes.headers['set-cookie'] ?? []].flat().find((c: string) => c.includes('sid='))!.split(';')[0]!;
    await as(other, 'get', `/vendor/verification/files/${level2.files[0].id}`).expect(404);

    await send(2, identity).expect(409);
    await as(vendor, 'post', '/vendor/verification/9').attach('files', PDF, 'x.pdf').field('labels', 'CNIC front').expect(400);
    expect(documents.keys()).toHaveLength(3);

    // Skills: the certificate is optional, the two references are typed.
    await send(4, []).expect(400);
    const skills = await send(4, [], 'Ahmed 0300 1112223, Bilal 0300 4445556').expect(200);
    expect(skills.body.levels[3]).toMatchObject({ state: 'submitted', myNote: 'Ahmed 0300 1112223, Bilal 0300 4445556', files: [] });
  });

  it('takes plan requests once, and boosts only live services', async () => {
    await db.vendorProfile.update({ where: { userId: vendorId }, data: { plan: 'basic' } });
    const res = await as(vendor, 'post', '/vendor/plan/requests').send({ item: 'featured' }).expect(201);
    expect(res.body.openRequests).toEqual([expect.objectContaining({ item: 'featured', state: 'new' })]);
    await as(vendor, 'post', '/vendor/plan/requests').send({ item: 'featured' }).expect(409);
    await as(vendor, 'post', '/vendor/plan/requests').send({ item: 'boost', serviceId: '01a2a709-0000-7000-8000-000000000000' }).expect(400);
  });
});
