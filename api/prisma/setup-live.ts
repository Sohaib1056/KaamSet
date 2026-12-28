// First-time setup of the live database: the starting places, categories and settings,
// and the first owner of the admin portal. Safe to run again: it never deletes anything.
// Run on the server: docker compose exec api npm run setup:live -- --name "Full Name" --email you@yourdomain.pk
import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import { parseArgs } from 'node:util';
import { PasswordHasher } from '@nestjs/authentication';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { poolConfig } from '../src/database/prisma.service.js';
import { addStartingData } from './starting-data.js';

const { values } = parseArgs({ options: { name: { type: 'string' }, email: { type: 'string' } } });
const name = values.name?.trim() ?? '';
const email = values.email?.trim().toLowerCase() ?? '';
if (name.length < 3 || !/^\S+@\S+\.\S+$/.test(email)) {
  throw new Error('Give the first owner: --name "Full Name" --email you@yourdomain.pk');
}

const db = new PrismaClient({ adapter: new PrismaPg(poolConfig(process.env.DATABASE_URL!, process.env.DATABASE_CA || undefined)) });

async function main() {
  if ((await db.city.count()) === 0) {
    await addStartingData(db);
    console.log('Added the starting places, categories and settings.');
  } else {
    console.log('Places and categories are already there: left as they are.');
  }

  if (await db.user.findUnique({ where: { email }, select: { id: true } })) {
    console.log(`${email} already has an account: nothing changed.`);
    return;
  }
  // A password nobody knows: the owner sets their own with "Forgot password", so it is never printed or sent.
  const passwordHash = await new PasswordHasher().hash(randomBytes(24).toString('base64url'));
  const owner = await db.user.create({ data: { role: 'admin', name, email, passwordHash, settings: { create: {} } } });
  await db.adminMember.create({ data: { userId: owner.id, role: 'owner' } });
  console.log(`Owner account made for ${email}. Open /admin/forgot-password on the site to set the password.`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
