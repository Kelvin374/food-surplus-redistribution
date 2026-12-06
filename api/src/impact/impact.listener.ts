import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { ImpactService } from './impact.service.js';
import { ClaimCompletedEvent } from '../events/domain-events.js';

@Injectable()
export class ImpactListener {
  private readonly logger = new Logger(ImpactListener.name);

  constructor(private readonly impact: ImpactService) {}

  @OnEvent('claim.completed')
  async handleClaimCompleted(event: ClaimCompletedEvent): Promise<void> {
    try {
      await this.impact.record(event);
    } catch (error) {
      this.logger.warn(
        `Failed to handle claim.completed event: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }
}
