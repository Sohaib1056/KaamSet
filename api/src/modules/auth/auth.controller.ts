import { Body, Controller, Delete, Get, HttpCode, NotFoundException, Param, Post, UseGuards } from '@nestjs/common';
import { AuthenticationContext, CurrentUser, Public, SessionService, SignInService, type SessionRecord } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { AuthService } from './auth.service.js';
import type { AuthUser } from './auth.types.js';
import {
  changePasswordSchema,
  changePhoneSchema,
  registerSchema,
  resetCheckSchema,
  resetRequestSchema,
  resetSchema,
  signInSchema,
  type ChangePasswordDto,
  type ChangePhoneDto,
  type RegisterDto,
  type ResetDto,
  type SignInDto,
} from './dto/auth.schemas.js';

const MINUTE = 60_000;

/** Sign up, sign in and out, password reset and the signed-in user's own sessions. */
@Controller('auth')
@UseGuards(ThrottlerGuard)
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly signIns: SignInService,
    private readonly sessions: SessionService,
    private readonly context: AuthenticationContext<AuthUser, SessionRecord>,
  ) {}

  @Public()
  @Post('register')
  @Throttle({ default: { limit: 5, ttl: 10 * MINUTE } })
  async register(@Body({ schema: registerSchema }) body: RegisterDto) {
    const user = await this.auth.register(body);
    await this.signIns.signIn(user.id, { method: 'password' }); // sets the session cookie
    return { user };
  }

  @Public()
  @Post('sign-in')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: MINUTE } })
  async signIn(@Body({ schema: signInSchema }) body: SignInDto) {
    const user = await this.auth.verifyCredentials(body.email, body.password);
    await this.signIns.signIn(user.id, { method: 'password' });
    return { user };
  }

  @Public()
  @Post('sign-out')
  @HttpCode(204)
  async signOut() {
    await this.signIns.signOut(); // no cookie: nothing to do, same answer
  }

  @Get('me')
  @Can.Anyone()
  async me(@CurrentUser() user: AuthUser) {
    return { user: { ...user, photo: await this.auth.photoOf(user) } };
  }

  /** A new mobile number, with the current password. */
  @Post('phone')
  @HttpCode(200)
  @Can.Anyone()
  @Throttle({ default: { limit: 5, ttl: 10 * MINUTE } })
  changePhone(@CurrentUser() user: AuthUser, @Body({ schema: changePhoneSchema }) body: ChangePhoneDto) {
    return this.auth.changePhone(user, body);
  }

  @Post('password')
  @HttpCode(204)
  @Can.Anyone()
  @Throttle({ default: { limit: 5, ttl: 10 * MINUTE } })
  async changePassword(@CurrentUser() user: AuthUser, @Body({ schema: changePasswordSchema }) body: ChangePasswordDto) {
    await this.auth.changePassword(user, this.context.session?.id, body);
  }

  // ───── Forgot password ─────

  @Public()
  @Post('password-reset/request')
  @HttpCode(202)
  @Throttle({ default: { limit: 5, ttl: 15 * MINUTE } })
  requestReset(@Body({ schema: resetRequestSchema }) body: { email: string }) {
    this.auth.requestReset(body.email);
    return { message: 'If an account uses this email, a code is on its way.' };
  }

  @Public()
  @Post('password-reset/check')
  @HttpCode(204)
  @Throttle({ default: { limit: 10, ttl: 15 * MINUTE } })
  async checkReset(@Body({ schema: resetCheckSchema }) body: { email: string; code: string }) {
    await this.auth.checkResetCode(body.email, body.code);
  }

  @Public()
  @Post('password-reset')
  @HttpCode(204)
  @Throttle({ default: { limit: 10, ttl: 15 * MINUTE } })
  async reset(@Body({ schema: resetSchema }) body: ResetDto) {
    await this.auth.resetPassword(body);
  }

  // ───── Where you're signed in ─────

  @Get('sessions')
  @Can.Anyone()
  async listSessions(@CurrentUser() user: AuthUser) {
    const current = this.context.session?.id;
    const all = await this.sessions.list(user.id);
    return all
      .filter((s) => s.expiresAt > new Date())
      .sort((a, b) => b.lastActiveAt.getTime() - a.lastActiveAt.getTime())
      .map((s) => ({ id: s.id, current: s.id === current, device: s.metadata?.device ?? null, lastActiveAt: s.lastActiveAt, createdAt: s.createdAt }));
  }

  @Post('sessions/sign-out-others')
  @HttpCode(204)
  @Can.Anyone()
  async signOutOthers(@CurrentUser() user: AuthUser) {
    await this.sessions.revokeAll(user.id, { except: this.context.session?.id });
  }

  @Delete('sessions/:id')
  @HttpCode(204)
  @Can.Anyone()
  async revokeSession(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    if (!(await this.sessions.revoke(id, { userId: user.id }))) throw new NotFoundException('This session was not found.');
  }
}
