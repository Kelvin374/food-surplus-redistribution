import type { Prisma } from '../../generated/prisma/client.js';
import { toUserSummary } from '../../users/mappers/user.mapper.js';
import type { ClaimResponseDto } from '../dto/claim-response.dto.js';

export type ClaimWithRelations = Prisma.ClaimGetPayload<{
  include: {
    listing: { include: { donor: { include: { organization: true } } } };
    receiver: { include: { organization: true } };
  };
}>;

export function toClaimResponse(
  claim: ClaimWithRelations,
  secret?: { pickupCode?: string; pickupQrDataUrl?: string },
): ClaimResponseDto {
  return {
    id: claim.id,
    listingId: claim.listingId,
    receiverId: claim.receiverId,
    quantity: claim.quantity,
    status: claim.status,
    pickupCodeLast4: claim.pickupCodeLast4,
    ...(secret?.pickupCode ? { pickupCode: secret.pickupCode } : {}),
    ...(secret?.pickupQrDataUrl
      ? { pickupQrDataUrl: secret.pickupQrDataUrl }
      : {}),
    note: claim.note,
    expiresAt: claim.expiresAt,
    confirmedAt: claim.confirmedAt,
    completedAt: claim.completedAt,
    cancelledAt: claim.cancelledAt,
    cancellationReason: claim.cancellationReason,
    createdAt: claim.createdAt,
    updatedAt: claim.updatedAt,
    listing: {
      id: claim.listing.id,
      title: claim.listing.title,
      unit: claim.listing.unit,
      status: claim.listing.status,
      pickupStart: claim.listing.pickupStart,
      pickupEnd: claim.listing.pickupEnd,
      address: claim.listing.address,
    },
    receiver: toUserSummary(claim.receiver),
  };
}

