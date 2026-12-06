import type {
  Organization,
  User,
} from '../../generated/prisma/client.js';
import { OrgStatus } from '../../generated/prisma/enums.js';
import type {
  OrganizationSummaryDto,
  PublicUserProfileDto,
  UserResponseDto,
  UserSummaryDto,
} from '../dto/user-response.dto.js';

type UserWithOrganization = User & {
  organization: Pick<
    Organization,
    'id' | 'name' | 'type' | 'status'
  > | null;
};

function organizationSummary(
  organization: UserWithOrganization['organization'],
): OrganizationSummaryDto | null {
  if (!organization) return null;
  return {
    id: organization.id,
    name: organization.name,
    type: organization.type,
    status: organization.status,
  };
}

export function toUserResponse(user: UserWithOrganization): UserResponseDto {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone,
    latitude: user.latitude,
    longitude: user.longitude,
    radiusKm: user.radiusKm,
    dietaryPrefs: user.dietaryPrefs,
    emailNotifs: user.emailNotifs,
    inAppNotifs: user.inAppNotifs,
    isSuspended: user.isSuspended,
    suspendedUntil: user.suspendedUntil,
    noShowCount: user.noShowCount,
    organization: organizationSummary(user.organization),
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export function toUserSummary(user: UserWithOrganization): UserSummaryDto {
  return {
    id: user.id,
    name: user.name,
    role: user.role,
    organizationName:
      user.organization?.status === OrgStatus.APPROVED
        ? user.organization.name
        : null,
  };
}

export function toPublicProfile(
  user: UserWithOrganization,
  averageRating: number,
  reviewCount: number,
): PublicUserProfileDto {
  return {
    ...toUserSummary(user),
    averageRating,
    reviewCount,
    organization:
      user.organization?.status === OrgStatus.APPROVED
        ? organizationSummary(user.organization)
        : null,
    createdAt: user.createdAt,
  };
}

