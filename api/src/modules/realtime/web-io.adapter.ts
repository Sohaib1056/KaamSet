import type { INestApplication } from '@nestjs/common';
import { IoAdapter } from '@nestjs/platform-socket.io';
import type { Server, ServerOptions } from 'socket.io';
import { fromWebsite } from '../../common/proxy-secret.js';

/** Where the website opens its socket: under /api/v1 like every other call, so Next forwards it and the cookie stays first-party. */
export const SOCKET_PATH = '/api/v1/socket.io';

/** Socket.IO for the website only: same origins as CORS, and no client files served. */
export class WebIoAdapter extends IoAdapter {
  constructor(
    app: INestApplication,
    private readonly origins: string[],
    private readonly secret?: string,
  ) {
    super(app);
  }

  override createIOServer(port: number | undefined, options?: ServerOptions): Server {
    return super.createIOServer(port, {
      ...options,
      path: SOCKET_PATH,
      addTrailingSlash: false,
      serveClient: false,
      cors: { origin: this.origins, credentials: true },
      // Browsers send cookies on cross-site WebSocket handshakes too: refuse other sites.
      // With PROXY_SECRET set, only connections the website forwards are taken.
      allowRequest: (req, callback) =>
        callback(null, fromWebsite(req, this.secret) && (!req.headers.origin || this.origins.includes(req.headers.origin))),
    } as ServerOptions);
  }
}
