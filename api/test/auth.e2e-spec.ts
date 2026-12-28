import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PasswordHasher } from '@nestjs/authentication';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/database/prisma.service.js';
import { InMemoryMailTransport, MailTransport } from '@nestjs/mail';
import { AlertEmailsService } from '../src/modules/notifications/alert-emails.service.js';
import { setupApp } from '../src/setup.js';

// Runs against the local database; every account it makes uses this domain and is deleted afterwards.
const DOMAIN = '@auth-e2e.test';
const ORIGIN = 'http://localhost:3000';

describe('Sign up, sign in and password reset (e2e)', () => {
  let app: INestApplication;
  let db: PrismaService;
  const mailbox = new InMemoryMailTransport();
  const email = `ayesha${Date.now()}${DOMAIN}`;

  const post = (path: string, body: object, cookie?: string) => {
    const req = request(app.getHttpServer()).post(`/api/v1/auth/${path}`).set('Origin', ORIGIN).send(body);
    return cookie ? req.set('Cookie', cookie) : req;
  };
  const me = (cookie?: string) => {
    const req = request(app.getHttpServer()).get('/api/v1/auth/me');
    return cookie ? req.set('Cookie', cookie) : req;
  };
  /** The session cookie from a response, as a browser would send it back. */
  const cookieOf = (res: request.Response) => {
    const header = [res.headers['set-cookie'] ?? []].flat().find((c) => c.includes('sid='));
    expect(header).toBeDefined();
    return header!.split(';')[0]!;
  };
  const lastCode = () => /\b(\d{6})\b/.exec(mailbox.mails.at(-1)?.text ?? '')?.[1];

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PasswordHasher)
      .useValue(new PasswordHasher({ logN: 10 })) // fast hashes for tests
      .overrideProvider(MailTransport)
      .useValue(mailbox)
      .compile();
    app = moduleRef.createNestApplication();
    setupApp(app);
    await app.init();
    db = app.get(PrismaService);
  });

  afterAll(async () => {
    await db.user.deleteMany({ where: { email: { endsWith: DOMAIN } } });
    await app.close();
  });

  it('signs up, stays signed in, and signs out', async () => {
    const res = await post('register', { role: 'customer', name: 'Ayesha Test', email: email.toUpperCase(), phone: '0399 1234567', password: 'Start1234' }).expect(201);
    expect(res.body.user).toMatchObject({ email, role: 'customer', phone: '03991234567' });
    expect(res.body.user.passwordHash).toBeUndefined();
    const cookie = cookieOf(res);

    await me(cookie).expect(200);
    await post('sign-out', {}, cookie).expect(204);
    await me(cookie).expect(401);
  });

  it('refuses a second account with the same email', async () => {
    const res = await post('register', { role: 'vendor', name: 'Someone Else', email, phone: '0399 7654321', password: 'Start1234' }).expect(409);
    expect(res.body.error.code).toBe('CONFLICT');
  });

  it('answers a wrong password and an unknown email the same way', async () => {
    const wrong = await post('sign-in', { email, password: 'not-it-123' }).expect(401);
    const unknown = await post('sign-in', { email: `nobody${DOMAIN}`, password: 'not-it-123' }).expect(401);
    expect(wrong.body).toEqual(unknown.body);
  });

  it('keeps blocked accounts out', async () => {
    const blocked = `blocked${Date.now()}${DOMAIN}`;
    await post('register', { role: 'customer', name: 'Blocked User', email: blocked, phone: '0399 0000001', password: 'Start1234' }).expect(201);
    await db.user.update({ where: { email: blocked }, data: { status: 'blocked' } });
    const res = await post('sign-in', { email: blocked, password: 'Start1234' }).expect(403);
    expect(res.body.error.message).toContain('blocked');
  });

  it('resets a forgotten password with the emailed code and signs out every device', async () => {
    const session = cookieOf(await post('sign-in', { email, password: 'Start1234' }).expect(200));

    await post('password-reset/request', { email }).expect(202);
    await vi.waitFor(() => expect(lastCode()).toBeDefined());
    const code = lastCode()!;
    expect(mailbox.mails.at(-1)?.to.map((a) => a.address)).toEqual([email]);

    await post('password-reset/check', { email, code: code === '000000' ? '111111' : '000000' }).expect(400);
    await post('password-reset/check', { email, code }).expect(204);
    await post('password-reset', { email, code, password: 'Changed123' }).expect(204);
    await post('password-reset', { email, code, password: 'Again12345' }).expect(400); // a code works once

    await me(session).expect(401);
    await post('sign-in', { email, password: 'Start1234' }).expect(401);
    await post('sign-in', { email, password: 'Changed123' }).expect(200);
  });

  it('sends no code for an unknown email, with the same answer', async () => {
    const before = mailbox.mails.length;
    const res = await post('password-reset/request', { email: `ghost${DOMAIN}` }).expect(202);
    expect(res.body.message).toContain('If an account uses this email');
    await new Promise((r) => setTimeout(r, 200));
    expect(mailbox.mails.length).toBe(before);
  });

  it('emails the Contact Us form to support', async () => {
    const before = mailbox.mails.length;
    const bad = await request(app.getHttpServer()).post('/api/v1/contact').set('Origin', ORIGIN).send({ name: 'Ayesha', phone: '123', topic: 'General question', message: 'Short' }).expect(400);
    expect(Object.keys(bad.body.error.fields)).toEqual(expect.arrayContaining(['phone', 'message']));
    await request(app.getHttpServer())
      .post('/api/v1/contact')
      .set('Origin', ORIGIN)
      .send({ name: 'Ayesha Test', phone: '0399 1234567', topic: 'Upgrade my plan', message: 'I want the Verified plan for my shop.' })
      .expect(204);
    const mail = mailbox.mails.at(-1)!;
    expect(mailbox.mails.length).toBe(before + 1);
    expect(mail.subject).toContain('Upgrade my plan');
    expect(mail.text).toContain('03991234567');
  });

  it('emails alerts only to people who left them on, and account notices always', async () => {
    const user = await db.user.findUniqueOrThrow({ where: { email }, select: { id: true } });
    const emails = app.get(AlertEmailsService);
    const sentTo = () => mailbox.mails.filter((m) => m.to.some((t) => t.address === email)).length;

    const before = sentTo();
    await emails.send([user.id], { kind: 'booking', title: 'Booking accepted', text: 'Bilal accepted your booking.', link: '/dashboard/bookings' });
    expect(sentTo()).toBe(before + 1);
    expect(mailbox.mails.at(-1)!.text).toContain('http://localhost:3000/dashboard/bookings');

    await db.userSettings.upsert({ where: { userId: user.id }, create: { userId: user.id, alertRequests: false }, update: { alertRequests: false } });
    await emails.send([user.id], { kind: 'booking', title: 'Booking accepted', text: 'Bilal accepted your booking.' });
    expect(sentTo()).toBe(before + 1);
    await emails.send([user.id], { kind: 'alert', title: 'Problem decided', text: 'We looked into your report.' });
    expect(sentTo()).toBe(before + 2);
  });

  it('changes the mobile number with the current password', async () => {
    const password = 'Changed123'; // set by the password reset test above
    const cookie = cookieOf(await post('sign-in', { email, password }).expect(200));

    const wrong = await post('phone', { phone: '0399 5550001', current: 'not-it' }, cookie).expect(400);
    expect(wrong.body.error.fields).toHaveProperty('current');
    await post('phone', { phone: '123', current: password }, cookie).expect(400);
    // Another account's number.
    await post('register', { role: 'customer', name: 'Other Person', email: `other${Date.now()}${DOMAIN}`, phone: '0399 5550002', password: 'Start1234' }).expect(201);
    expect((await post('phone', { phone: '0399 5550002', current: password }, cookie).expect(409)).body.error.message).toContain('already used');

    const ok = await post('phone', { phone: '0399 5550001', current: password }, cookie).expect(200);
    expect(ok.body).toEqual({ phone: '03995550001', recheck: false });
    expect((await me(cookie).expect(200)).body.user.phone).toBe('03995550001');
  });
});
