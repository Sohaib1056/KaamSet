import { Logger, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { AuthenticationEvents, WsAuthenticator, type SessionRecord } from '@nestjs/authentication';
import { type OnGatewayConnection, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import type { Subscription } from 'rxjs';
import type { Server, Socket } from 'socket.io';
import type { AuthUser } from '../auth/auth.types.js';

/** What the server pushes to the website. Clients send nothing over the socket: writes go through the HTTP API. */
export type RealtimeEvents = {
  'message:new': { conversationId: string };
  'notification:new': { link: string | null };
};

const userRoom = (id: string) => `user:${id}`;
const sessionRoom = (id: string) => `session:${id}`;

/**
 * Live updates for signed-in customers and vendors. Each browser tab joins a room for its user,
 * so the API can reach every tab of one person. Signing out closes that session's sockets.
 */
@WebSocketGateway()
export class RealtimeGateway implements OnGatewayConnection, OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RealtimeGateway.name);
  private signOuts?: Subscription;
  @WebSocketServer() private readonly server!: Server;

  constructor(
    private readonly wsAuth: WsAuthenticator,
    private readonly authEvents: AuthenticationEvents,
  ) {}

  /** The session cookie signs the socket in; without one the socket is closed. */
  async handleConnection(client: Socket) {
    const result = await this.wsAuth.authenticateConnection(client);
    if (!result) return;
    const user = result.user as AuthUser;
    const session = result.session as SessionRecord | undefined;
    await client.join(session ? [userRoom(user.id), sessionRoom(session.id)] : [userRoom(user.id)]);
  }

  onModuleInit() {
    // A socket keeps its sign-in after the cookie is revoked, so close it when the session ends.
    this.signOuts = this.authEvents.events$.subscribe((e) => {
      if (e.type === 'password-reset' || (e.type === 'sign-out' && e.everywhere)) this.disconnectUser(e.userId);
      else if (e.type === 'sign-out' && e.sessionId) this.server?.in(sessionRoom(e.sessionId)).disconnectSockets(true);
    });
  }

  onModuleDestroy() {
    this.signOuts?.unsubscribe();
  }

  /** Sends an event to every open tab of one user. Never throws: a live update is a bonus, not part of the write. */
  toUser<E extends keyof RealtimeEvents>(userId: string, event: E, payload: RealtimeEvents[E]) {
    try {
      this.server?.to(userRoom(userId)).emit(event, payload);
    } catch (e) {
      this.logger.warn(`Could not send ${event}: ${String(e)}`);
    }
  }

  /** Closes a user's sockets, e.g. when their account is blocked. */
  disconnectUser(userId: string) {
    this.server?.in(userRoom(userId)).disconnectSockets(true);
  }
}
