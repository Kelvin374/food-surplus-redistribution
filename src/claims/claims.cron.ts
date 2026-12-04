import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ClaimsService } from './claims.service.js';

@Injectable()
export class ClaimsCron {
  private readonly logger = new Logger(ClaimsCron.name);
  private running = false;

  constructor(
    private readonly claims: ClaimsService,
    private readonly events: EventEmitter2,
    private readonly config: ConfigService,
  ) {}

  @Cron(CronExpression.EVERY_10_MINUTES)
  async handleClaimLifecycle(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      const expired = await this.claims.expireDueClaims();
      this.logger.log(`Claim lifecycle processed ${expired} expiries`);
    } catch (error) {
      this.logger.error(
        `Claim lifecycle cron failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    } finally {
      this.running = false;
    }
  }
}
