import type { Organization, User } from '../../generated/prisma/client.js';
import { OrgStatus } from '../../generated/prisma/enums.js';
import { toUserSummary } from '../../users/mappers/user.mapper.js';
import type {
  OrganizationResponseDto,
  PublicOrganizationDto,
} from '../dto/organization-response.dto.js';

type OrganizationWithOwner = Organization & { owner?: User | null };

export function toOrganizationResponse(
  organization: OrganizationWithOwner,
): OrganizationResponseDto {
  return {
    id: organization.id,
    ownerId: organization.ownerId,
    name: organization.name,
    type: organization.type,
    registrationNumber: organization.registrationNumber,
    description: organization.description,
    address: organization.address,
    contactEmail: organization.contactEmail,
    contactPhone: organization.contactPhone,
    website: organization.website,
    documentUrl: organization.documentUrl,
    status: organization.status,
    reviewNote: organization.reviewNote,
    reviewedAt: organization.reviewedAt,
    reviewedById: organization.reviewedById,
    createdAt: organization.createdAt,
    updatedAt: organization.updatedAt,
    ...(organization.owner
      ? {
          owner: toUserSummary({
            ...organization.owner,
            organization: null,
          }),
        }
      : {}),
  };
}

export function toPublicOrganization(
  organization: Organization,
): PublicOrganizationDto {
  if (organization.status !== OrgStatus.APPROVED) {
    throw new Error('Only approved organizations can be exposed publicly');
  }
  return {
    id: organization.id,
    name: organization.name,
    type: organization.type,
    description: organization.description,
    address: organization.address,
    website: organization.website,
    createdAt: organization.createdAt,
  };
}

