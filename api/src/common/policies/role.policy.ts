import { Policy } from '@nestjs/authorization';
import type { AuthUser } from '../../modules/auth/auth.types.js';

/**
 * Which portal a route belongs to: `@Can(RolePolicy, 'admin')` on admin routes, and so on.
 * Record rules (a vendor edits only their own services) live in each module's own policy.
 */
@Policy()
export class RolePolicy {
  customer(user: AuthUser | null) {
    return user?.role === 'customer';
  }

  vendor(user: AuthUser | null) {
    return user?.role === 'vendor';
  }

  /** Customers and vendors, for what both portals do, such as uploading photos. */
  member(user: AuthUser | null) {
    return user?.role === 'customer' || user?.role === 'vendor';
  }

  admin(user: AuthUser | null) {
    return user?.role === 'admin';
  }
}
