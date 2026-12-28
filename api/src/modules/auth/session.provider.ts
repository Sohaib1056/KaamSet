import { Injectable } from '@nestjs/common';
import { AuthenticationRegistry, SessionCookieProvider, type SessionRecord } from '@nestjs/authentication';
import { AuthService } from './auth.service.js';
import type { AuthUser } from './auth.types.js';

/** Signs requests in from the session cookie. The user is loaded fresh each time, so a block or role change applies at once. */
@Injectable()
export class SessionAuth extends SessionCookieProvider<AuthUser> {
  constructor(
    private readonly auth: AuthService,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this);
  }

  validate(session: SessionRecord) {
    return this.auth.findActiveUser(session.userId);
  }
}
