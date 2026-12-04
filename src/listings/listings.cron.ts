import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ListingsService } from './listings.service.js';
import {
  ListingExpiredEvent,
  ListingExpiringEvent,
} from '../events/domain-events.js';

@Injectable()
export class ListingsCron {
  private readonly logger = new Logger(ListingsCron.name);
  private running = false;

  constructor(
    private readonly listings: ListingsService,
    private readonly events: EventEmitter2,
    private readonly config: ConfigService,
  ) {}

  @Cron(CronExpression.EVERY_10_MINUTES)
  async handleListingLifecycle(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      await this.sendExpiryReminders();
      await this.expireListings();
      await this.generateRecurringListings();
    } catch (error) {
      this.logger.error(
        `Listing lifecycle cron failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    } finally {
      this.running = false;
    }
  }

  private async sendExpiryReminders(): Promise<void> {
    const reminderHours = this.config.getOrThrow<number>(
      'listings.expiryReminderHours',
    );
    const listings = await this.listings.findExpiring(reminderHours);
    for (const listing of listings) {
      await this.listings.markReminderSent(listing.id);
      this.events.emit(
        'listing.expiring',
        new ListingExpiringEvent(listing.id, listing.donorId),
      );
    }
    if (listings.length > 0) {
      this.logger.log(`Sent ${listings.length} listing expiry reminders`);
    }
  }

  private async expireListings(): Promise<void> {
    const expired = await this.listings.expireDueListings();
    for (const listing of expired) {
      this.events.emit(
        'listing.expired',
        new ListingExpiredEvent(listing.id, listing.donorId),
      );
    }
    if (expired.length > 0) {
      this.logger.log(`Expired ${expired.length} listings`);
    }
  }

  private async generateRecurringListings(): Promise<void> {
    const templates = await this.listings.findDueRecurringTemplates();
    let created = 0;

    for (const template of templates) {
      const details = await this.listings.getTemplateForCron(template.id);
      if (!details?.recurringCron) continue;

      const occurrence = details.nextRecurringAt;
      if (!occurrence) continue;

      try {
        const instance = await this.listings.createRecurringInstance(
          template.id,
          occurrence,
        );
        if (instance) created += 1;
        await this.listings.advanceRecurringTemplate(
          template.id,
          details.recurringTimezone,
          details.recurringCron,
          details.recurringUntil,
          occurrence,
        );
      } catch (error) {
        this.logger.error(
          `Failed to generate recurring instance for ${template.id}: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
    }

    if (created > 0) {
      this.logger.log(`Generated ${created} recurring listing instances`);
    }
  }
}
