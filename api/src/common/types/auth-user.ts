import type { OrgStatus, Role } from '../../generated/prisma/enums.js';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  organizationId: string | null;
  organizationStatus: OrgStatus | null;
  isSuspended: boolean;
}

