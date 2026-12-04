import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { MailService } from './mail.service.js';
import { NotificationsController } from './notifications.controller.js';
import { NotificationsListener } from './notifications.listener.js';
import { NotificationsProcessor } from './notifications.processor.js';
import { NotificationsService } from './notifications.service.js';

const queueEnabled = process.env.QUEUE_ENABLED !== 'false';

@Module({
  imports: queueEnabled ? [BullModule.registerQueue({ name: 'notifications' })] : [],
  controllers: [NotificationsController],
  providers: [
    MailService,
    NotificationsListener,
    ...(queueEnabled ? [NotificationsProcessor] : []),
    NotificationsService,
  ],
})
export class NotificationsModule {}
