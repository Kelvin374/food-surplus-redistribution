export const DOMAIN_EVENTS = {
  LISTING_CREATED: 'listing.created',
  LISTING_EXPIRING: 'listing.expiring',
  LISTING_EXPIRED: 'listing.expired',
  CLAIM_CREATED: 'claim.created',
  CLAIM_CONFIRMED: 'claim.confirmed',
  CLAIM_COMPLETED: 'claim.completed',
  CLAIM_CANCELLED: 'claim.cancelled',
  CLAIM_EXPIRED: 'claim.expired',
  ORGANIZATION_REVIEWED: 'organization.reviewed',
  USER_SUSPENDED: 'user.suspended',
} as const;

export class ListingCreatedEvent {
  constructor(
    public readonly listingId: string,
    public readonly donorId: string,
  ) {}
}

export class ListingExpiringEvent {
  constructor(
    public readonly listingId: string,
    public readonly donorId: string,
  ) {}
}

export class ListingExpiredEvent {
  constructor(
    public readonly listingId: string,
    public readonly donorId: string,
  ) {}
}

export class ClaimCreatedEvent {
  constructor(
    public readonly claimId: string,
    public readonly listingId: string,
    public readonly receiverId: string,
    public readonly donorId: string,
    public readonly quantity: number,
  ) {}
}

export class ClaimConfirmedEvent {
  constructor(
    public readonly claimId: string,
    public readonly listingId: string,
    public readonly receiverId: string,
    public readonly donorId: string,
  ) {}
}

export class ClaimCompletedEvent {
  constructor(
    public readonly claimId: string,
    public readonly listingId: string,
    public readonly receiverId: string,
    public readonly donorId: string,
  ) {}
}

export class ClaimCancelledEvent {
  constructor(
    public readonly claimId: string,
    public readonly listingId: string,
    public readonly receiverId: string,
    public readonly donorId: string,
    public readonly cancelledBy: 'RECEIVER' | 'DONOR' | 'ADMIN',
  ) {}
}

export class ClaimExpiredEvent {
  constructor(
    public readonly claimId: string,
    public readonly listingId: string,
    public readonly receiverId: string,
    public readonly donorId: string,
    public readonly noShow: boolean,
  ) {}
}

export class OrganizationReviewedEvent {
  constructor(
    public readonly organizationId: string,
    public readonly ownerId: string,
    public readonly approved: boolean,
    public readonly note?: string,
  ) {}
}

export class UserSuspendedEvent {
  constructor(
    public readonly userId: string,
    public readonly reason: string,
    public readonly suspendedUntil: Date,
  ) {}
}
