import { randomInt } from 'node:crypto';
import { BadRequestException, ConflictException, ForbiddenException, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { PasswordHasher, SessionService } from '@nestjs/authentication';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../database/prisma.service.js';
import { PhotoLinks } from '../../integrations/storage/photo-links.js';
import { Mailer } from '@nestjs/mail';
import type { AuthUser } from './auth.types.js';
import type { ChangePasswordDto, ChangePhoneDto, RegisterDto, ResetDto } from './dto/auth.schemas.js';

/** Fields every response may carry: never the password hash. */
const publicFields = { id: true, email: true, phone: true, name: true, role: true, status: true } as const;

const RESET_TTL_MS = 15 * 60 * 1000;
const RESET_MAX_ATTEMPTS = 5;
/** Codes one account can ask for in one `RESET_TTL_MS` window. */
const RESET_MAX_PER_WINDOW = 3;
const WRONG_CODE = 'This code is wrong or has expired. Ask for a new one.';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly db: PrismaService,
    private readonly hasher: PasswordHasher,
    private readonly sessions: SessionService,
    private readonly mailer: Mailer,
    private readonly links: PhotoLinks,
  ) {}

  /** A vendor's profile photo, for the portal's top bar; null for everyone else or without a photo. */
  async photoOf(user: AuthUser) {
    if (user.role !== 'vendor') return null;
    const p = await this.db.vendorProfile.findUnique({ where: { userId: user.id }, select: { photoKey: true } });
    return this.links.url(p?.photoKey ?? null);
  }

  /** The user behind a session, or null when the account is gone, blocked or suspended. */
  findActiveUser(id: string): Promise<AuthUser | null> {
    return this.db.user.findFirst({ where: { id, status: 'active' }, select: publicFields });
  }

  async register(dto: RegisterDto): Promise<AuthUser> {
    if (dto.role === 'vendor') {
      const open = await this.db.setting.findUnique({ where: { key: 'vendor_signup_open' }, select: { value: true } });
      if (open?.value === false) throw new ForbiddenException('New vendor sign-ups are paused for now. Please try again later.');
    }
    const passwordHash = await this.hasher.hash(dto.password);
    try {
      return await this.db.user.create({
        data: { role: dto.role, name: dto.name, email: dto.email, phone: dto.phone, passwordHash, settings: { create: {} } },
        select: publicFields,
      });
    } catch (error) {
      // Insert first and map the unique violation: a lookup before the insert would race.
      if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002') throw error;
      const emailTaken = await this.db.user.count({ where: { email: dto.email } });
      throw new ConflictException(
        emailTaken ? 'An account with this email already exists. Sign in instead.' : 'This mobile number is already used by another account.',
      );
    }
  }

  /** Checks email and password. Unknown email and wrong password get the same answer in the same time. */
  async verifyCredentials(email: string, password: string): Promise<AuthUser> {
    const found = await this.db.user.findUnique({ where: { email }, select: { ...publicFields, passwordHash: true } });
    const valid = await this.hasher.verify(password, found?.passwordHash);
    if (!valid || !found) throw new UnauthorizedException('Wrong email or password.');
    const { passwordHash, ...user } = found;
    if (user.status !== 'active') {
      throw new ForbiddenException(
        user.role === 'vendor' ? 'Your vendor account is suspended. Please contact support.' : 'Your account is blocked. Please contact support.',
      );
    }
    await this.db.user.update({
      where: { id: user.id },
      data: { lastSeenAt: new Date(), ...(this.hasher.needsRehash(passwordHash) && { passwordHash: await this.hasher.hash(password) }) },
    });
    return user;
  }

  async changePassword(user: AuthUser, currentSessionId: string | undefined, dto: ChangePasswordDto) {
    const found = await this.db.user.findUniqueOrThrow({ where: { id: user.id }, select: { passwordHash: true } });
    if (!(await this.hasher.verify(dto.current, found.passwordHash))) {
      throw new BadRequestException({ message: ['current: Your current password is not right.'] });
    }
    await this.db.user.update({ where: { id: user.id }, data: { passwordHash: await this.hasher.hash(dto.password) } });
    // Whoever knew the old password is signed out everywhere else.
    await this.sessions.revokeAll(user.id, { except: currentSessionId });
  }

  /**
   * A new mobile number, with the current password. A vendor whose number was checked (level 1)
   * loses that badge: our team confirms the new number again.
   */
  async changePhone(user: AuthUser, dto: ChangePhoneDto) {
    const found = await this.db.user.findUniqueOrThrow({ where: { id: user.id }, select: { passwordHash: true, phone: true } });
    if (!(await this.hasher.verify(dto.current, found.passwordHash))) {
      throw new BadRequestException({ message: ['current: Your current password is not right.'] });
    }
    if (found.phone === dto.phone) return { phone: dto.phone, recheck: false };
    let recheck = false;
    try {
      await this.db.$transaction(async (tx) => {
        await tx.user.update({ where: { id: user.id }, data: { phone: dto.phone } });
        if (user.role !== 'vendor') return;
        const badge = await tx.vendorBadge.deleteMany({ where: { vendorId: user.id, level: 1 } });
        await tx.verificationRequest.updateMany({
          where: { vendorId: user.id, level: 1, status: 'approved' },
          data: { status: 'rejected', adminNote: 'Your mobile number changed. Send this level again so we can confirm the new number.' },
        });
        recheck = badge.count > 0;
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('This mobile number is already used by another account.');
      }
      throw error;
    }
    return { phone: dto.phone, recheck };
  }

  // ───────────── Forgot password: email → 6 digit code → new password ─────────────

  /**
   * Answers at once, the same way for every address: the lookup and the email happen afterwards,
   * so neither the answer nor its timing tells anyone which emails have an account.
   */
  requestReset(email: string) {
    this.sendResetCode(email).catch((error: unknown) => this.logger.error('Could not send a reset code', error));
  }

  private async sendResetCode(email: string) {
    const user = await this.db.user.findFirst({ where: { email, status: 'active' }, select: { id: true, email: true, name: true } });
    if (!user) return;
    const since = new Date(Date.now() - RESET_TTL_MS);
    const recent = await this.db.passwordResetCode.count({ where: { userId: user.id, createdAt: { gt: since } } });
    if (recent >= RESET_MAX_PER_WINDOW) return;

    const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
    const codeHash = await this.hasher.hash(code);
    await this.db.$transaction([
      // Only the newest code works.
      this.db.passwordResetCode.updateMany({ where: { userId: user.id, usedAt: null }, data: { usedAt: new Date() } }),
      this.db.passwordResetCode.create({ data: { userId: user.id, codeHash, expiresAt: new Date(Date.now() + RESET_TTL_MS) } }),
    ]);
    await this.mailer.send({
      to: user.email,
      subject: 'Your KaamSet password reset code',
      text: [
        `Hi ${user.name},`,
        '',
        `Your code to reset your KaamSet password is ${code}. It works for 15 minutes.`,
        '',
        'If you did not ask for this, ignore this email. Your password stays the same.',
      ].join('\n'),
    });
  }

  /** Step 2 of the form: is the code right? Every guess counts against the code's limit. */
  async checkResetCode(email: string, code: string) {
    await this.matchResetCode(email, code);
  }

  /** Step 3: sets the new password and signs the user out everywhere. */
  async resetPassword({ email, code, password }: ResetDto) {
    const match = await this.matchResetCode(email, code);
    const passwordHash = await this.hasher.hash(password);
    const spent = await this.db.$transaction(async (tx) => {
      const { count } = await tx.passwordResetCode.updateMany({ where: { id: match.codeId, usedAt: null }, data: { usedAt: new Date() } });
      if (count === 0) return false; // another request used it first
      await tx.user.update({ where: { id: match.userId }, data: { passwordHash } });
      return true;
    });
    if (!spent) throw new BadRequestException(WRONG_CODE);
    await this.sessions.revokeAll(match.userId);
  }

  private async matchResetCode(email: string, code: string) {
    const pending = await this.db.passwordResetCode.findFirst({
      where: { user: { email, status: 'active' }, usedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' },
      select: { id: true, userId: true, codeHash: true },
    });
    // Count the guess before checking it, so parallel guesses cannot get past the limit.
    const counted = pending
      ? (await this.db.passwordResetCode.updateMany({
          where: { id: pending.id, attempts: { lt: RESET_MAX_ATTEMPTS } },
          data: { attempts: { increment: 1 } },
        })).count
      : 0;
    // With no code, verify() checks a dummy hash, so the timing is the same.
    const valid = await this.hasher.verify(code, counted ? pending?.codeHash : undefined);
    if (!valid || !pending) throw new BadRequestException(WRONG_CODE);
    return { codeId: pending.id, userId: pending.userId };
  }
}
