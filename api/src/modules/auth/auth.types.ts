import type { Role, UserStatus } from '../../generated/prisma/client.js';

/** The signed-in user as the API sees it on every request. Never carries the password hash. */
export type AuthUser = {
  id: string;
  email: string;
  phone: string | null;
  name: string;
  role: Role;
  status: UserStatus;
};

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: AuthUser;
  }
}
