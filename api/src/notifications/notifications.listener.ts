import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import {
  ClaimCancelledEvent,
  ClaimCompletedEvent,
  ClaimConfirmedEvent,
  ClaimCreatedEvent,
  ClaimExpiredEvent,
  ListingCreatedEvent,
  ListingExpiredEvent,
  ListingExpiringEvent,
  OrganizationReviewedEvent,
  UserSuspendedEvent,
} from '../events/domain-events.js';
import { NotificationsService } from './notifications.service.js';
import { NotificationType } from '../generated/prisma/client.js';
import type { NotificationPayload } from './notifications.service.js';

@Injectable()
export class NotificationsListener {
  constructor(private readonly notifications: NotificationsService) {}

  @OnEvent('listing.created')
  async handleListingCreated(event: ListingCreatedEvent): Promise<void> {
    await this.notifications.notify(
      event.donorId,
      NotificationType.LISTING_CREATED,
      'Listing published',
      'Your surplus food listing is now visible to receivers nearby.',
      { listingId: event.listingId },
    );
  }

  @OnEvent('listing.expiring')
  async handleListingExpiring(event: ListingExpiringEvent): Promise<void> {
    await this.notifications.notify(
      event.donorId,
      NotificationType.LISTING_EXPIRING,
      'Listing expiring soon',
      'The pickup window for this listing closes soon; receivers can still claim it.',
      { listingId: event.listingId },
    );
  }

  @OnEvent('listing.expired')
  async handleListingExpired(event: ListingExpiredEvent): Promise<void> {
    await this.notifications.notify(
      event.donorId,
      NotificationType.LISTING_EXPIRED,
      'Listing expired',
      'The pickup window for this listing has expired and the listing was closed.',
      { listingId: event.listingId },
    );
  }

  @OnEvent('claim.created')
  async handleClaimCreated(event: ClaimCreatedEvent): Promise<void> {
    await this.notifications.notify(
      event.donorId,
      NotificationType.CLAIM_CREATED,
      'New food claim received',
      'A receiver has reserved surplus food from your listing.',
      { listingId: event.listingId, claimId: event.claimId },
    );

    await this.notifications.notify(
      event.receiverId,
      NotificationType.CLAIM_CREATED,
      'Claim received',
      'Your claim has been recorded and a pickup code was issued.',
      { listingId: event.listingId, claimId: event.claimId },
    );
  }

  @OnEvent('claim.confirmed')
  async handleClaimConfirmed(event: ClaimConfirmedEvent): Promise<void> {
    await this.notifications.notify(
      event.receiverId,
      NotificationType.CLAIM_CONFIRMED,
      'Pickup confirmed',
      'The donation has been confirmed as picked up.',
      { claimId: event.claimId, listingId: event.listingId },
    );
  }

  @OnEvent('claim.completed')
  async handleClaimCompleted(event: ClaimCompletedEvent): Promise<void> {
    await this.notifications.notify(
      event.receiverId,
      NotificationType.CLAIM_COMPLETED,
      'Donation completed',
      'Thank you! The surplus food handover was recorded and impact measured.',
      { claimId: event.claimId, listingId: event.listingId },
    );

    await this.notifications.notify(
      event.donorId,
      NotificationType.CLAIM_COMPLETED,
      'Donation completed',
      'The surplus food handover was recorded and impact measured.',
      { claimId: event.claimId, listingId: event.listingId },
    );
  }

  @OnEvent('claim.cancelled')
  async handleClaimCancelled(event: ClaimCancelledEvent): Promise<void> {
    const receiver =
      event.cancelledBy === 'RECEIVER'
        ? event.receiverId
        : event.donorId;
    const donor =
      event.cancelledBy === 'RECEIVER'
        ? event.donorId
        : event.receiverId;

    await this.notifications.notify(
      donor,
      NotificationType.CLAIM_CANCELLED,
      'Claim cancelled',
      'A receiver cancelled the surplus food reservation.',
      { claimId: event.claimId, listingId: event.listingId },
    );

    if (event.cancelledBy === 'RECEIVER') {
      return;
    }
    await this.notifications.notify(
      receiver,
      NotificationType.CLAIM_CANCELLED,
      'Donation cancelled',
      'The surplus food reservation was cancelled.',
      { claimId: event.claimId, listingId: event.listingId },
    );
  }

  @OnEvent('claim.expired')
  async handleClaimExpired(event: ClaimExpiredEvent): Promise<void> {
    await this.notifications.notify(
      event.receiverId,
      NotificationType.CLAIM_EXPIRED,
      event.noShow ? 'Pickup marked no-show' : 'Pickup expired',
      event.noShow
        ? 'No pickup was recorded; the claim was marked as a no-show.'
        : 'The pickup window expired before completion.',
      { claimId: event.claimId, listingId: event.listingId },
    );
  }

  @OnEvent('organization.reviewed')
  async handleOrganizationReviewed(event: OrganizationReviewedEvent): Promise<void> {
    await this.notifications.notify(
      event.ownerId,
      event.approved
        ? NotificationType.ORGANIZATION_APPROVED
        : NotificationType.ORGANIZATION_REJECTED,
      event.approved ? 'Organization approved' : 'Organization rejected',
      event.approved
        ? 'Your organization was approved; you can now publish listings.'
        : 'Your organization was rejected; please review the note and reapply.',
      { organizationId: event.organizationId },
    );
  }

  @OnEvent('user.suspended')
  async handleUserSuspended(event: UserSuspendedEvent): Promise<void> {
    await this.notifications.notify(
      event.userId,
      NotificationType.ACCOUNT_SUSPENDED,
      'Account suspended',
      `Account action: ${event.reason}.`,
      { suspendedUntil: event.suspendedUntil.toISOString() },
    );
  }
}
