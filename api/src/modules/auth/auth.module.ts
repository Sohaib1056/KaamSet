import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthenticationModule } from '@nestjs/authentication';
import { AuthorizationModule } from '@nestjs/authorization';
import { ThrottlerModule } from '@nestjs/throttler';
import type { Env } from '../../config/env.js';
import { RolePolicy } from '../../common/policies/role.policy.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { SessionAuth } from './session.provider.js';
import { PrismaSessionStore } from './session.store.js';

/** "Chrome on Windows" from a user agent, for the "Where you're signed in" list. */
function deviceName(userAgent = '') {
  const browser = /Edg\//.test(userAgent) ? 'Edge' : /Chrome\//.test(userAgent) ? 'Chrome' : /Firefox\//.test(userAgent) ? 'Firefox' : /Safari\//.test(userAgent) ? 'Safari' : 'Browser';
  const os = /Android/.test(userAgent) ? 'Android' : /iPhone|iPad/.test(userAgent) ? 'iPhone' : /Windows/.test(userAgent) ? 'Windows' : /Mac OS/.test(userAgent) ? 'Mac' : /Linux/.test(userAgent) ? 'Linux' : 'unknown device';
  return `${browser} on ${os}`;
}

@Module({
  imports: [
    // Authentication first: its global guard sets the user that the authorization guard reads.
    AuthenticationModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        session: {
          absoluteTtl: '30d',
          idleTtl: '7d',
          trustedOrigins: config.get('WEB_ORIGIN', { infer: true }).split(','),
          metadata: (request) => ({ device: deviceName(request.headers['user-agent']) }),
        },
      }),
    }),
    AuthorizationModule.forRoot(),
    ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 60 }]),
  ],
  controllers: [AuthController],
  providers: [AuthService, SessionAuth, PrismaSessionStore, RolePolicy],
  exports: [AuthService],
})
export class AuthModule {}
