import type {
  Listing,
  Organization,
  User,
} from '../../generated/prisma/client.js';
import { OrgStatus } from '../../generated/prisma/enums.js';
import { toUserSummary } from '../../users/mappers/user.mapper.js';
import type { ListingResponseDto } from '../dto/listing-response.dto.js';

export type ListingWithRelations = Listing & {
  donor: User & { organization: Organization | null };
  organization: Organization | null;
};

export function toListingResponse(
  listing: ListingWithRelations,
  distanceMeters: number | null = null,
): ListingResponseDto {
  return {
    id: listing.id,
    donorId: listing.donorId,
    organizationId: listing.organizationId,
    title: listing.title,
    description: listing.description,
    category: listing.category,
    quantity: listing.quantity,
    quantityLeft: listing.quantityLeft,
    unit: listing.unit,
    dietaryTags: listing.dietaryTags,
    allergens: listing.allergens,
    photoUrl: listing.photoUrl,
    latitude: listing.latitude,
    longitude: listing.longitude,
    address: listing.address,
    pickupInstructions: listing.pickupInstructions,
    pickupStart: listing.pickupStart,
    pickupEnd: listing.pickupEnd,
    expiresAt: listing.expiresAt,
    status: listing.status,
    isRecurring: listing.isRecurring,
    recurringCron: listing.recurringCron,
    recurringUntil: listing.recurringUntil,
    createdAt: listing.createdAt,
    updatedAt: listing.updatedAt,
    distanceMeters,
    donor: toUserSummary(listing.donor),
    organization:
      listing.organization && listing.organization.status === OrgStatus.APPROVED
        ? {
            id: listing.organization.id,
            name: listing.organization.name,
            type: listing.organization.type,
            status: listing.organization.status,
          }
        : null,
  };
}

