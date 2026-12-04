import { Injectable, Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { MailService } from './mail.service.js';
import { NotificationsService } from './notifications.service.js';

export interface NotificationEmailJob {
  notificationId: string | null;
  userId: string;
  type: string;
  title: string;
  body: string;
}

@Processor('notifications')
@Injectable()
export class NotificationsProcessor extends WorkerHost {
  private readonly logger = new Logger(NotificationsProcessor.name);

  constructor(
    private readonly notifications: NotificationsService,
    private readonly mail: MailService,
  ) {
    super();
  }

  async process(job: Job<NotificationEmailJob>): Promise<void> {
    const payload = job.data as NotificationEmailJob;
    if (!payload?.userId) {
      this.logger.warn(`Notification email job ${job.id} has no userId`);
      return;
    }

    const recipient = await this.notifications.getEmailRecipient(payload.userId);
    if (!recipient?.email) {
      return;
    }

    try {
      await this.mail.send({
        to: recipient.email,
        subject: `[FoodSurplus] ${payload.title}`,
        text: payload.body,
        html: `<p>${payload.body.replaceAll(/\n/g, '<br/>')}</p>`,
      });
    } catch (error) {
      this.logger.warn(
        `Failed to process notification email job ${job.id}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }
}
