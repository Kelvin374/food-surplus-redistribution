import { Injectable, Logger, Optional } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service.js';
import { Prisma, NotificationType, Notification } from '../generated/prisma/client.js';
import type { NotificationsQueryDto } from './dto/notifications-query.dto.js';

export interface NotificationPayload {
  listingId?: string;
  claimId?: string;
  organizationId?: string;
  [key: string]: unknown;
}

export interface NotificationResult {
  notification: Notification | null;
  queued: boolean;
}

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Optional() @InjectQueue('notifications') private readonly queue?: Queue,
  ) {}

  async getEmailRecipient(
    userId: string,
  ): Promise<{ email: string } | null> {
    return this.prisma.user.findUnique({
      where: { id: userId },
      select: { email: true },
    });
  }

  async notify(
    userId: string,
    type: NotificationType,
    title: string,
    body: string,
    payload?: Prisma.InputJsonValue,
  ): Promise<NotificationResult> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { emailNotifs: true, inAppNotifs: true, email: true },
    });
    if (!user) return { notification: null, queued: false };

    let notification: Notification | null = null;
    if (user.inAppNotifs) {
      notification = await this.prisma.notification.create({
        data: {
          userId,
          type,
          title,
          body,
          payload: payload ?? undefined,
        },
      });
    }

    let queued = false;
    if (user.emailNotifs && user.email && this.queue) {
      try {
        await this.queue.add(
          'notification-email',
          {
            notificationId: notification?.id ?? null,
            userId,
            type,
            title,
            body,
          },
          { jobId: `${userId}:${type}:${Date.now()}` },
        );
        queued = true;
      } catch (error) {
        this.logger.warn(
          `Failed to enqueue notification email for user ${userId}: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
    }

    return { notification, queued };
  }

  async list(
    userId: string,
    dto: NotificationsQueryDto,
  ): Promise<{ data: Array<Record<string, unknown>>; meta: { total: number } }> {
    const where: Record<string, unknown> = { userId };
    if (dto.type) where.type = dto.type;

    const [items, total] = await Promise.all([
      this.prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (dto.page - 1) * dto.limit,
        take: dto.limit,
        select: {
          id: true,
          type: true,
          title: true,
          body: true,
          payload: true,
          readAt: true,
          createdAt: true,
        },
      }),
      this.prisma.notification.count({ where }),
    ]);

    return { data: items, meta: { total } };
  }

  async markRead(userId: string, notificationId: string): Promise<boolean> {
    const updated = await this.prisma.notification.updateMany({
      where: { id: notificationId, userId },
      data: { readAt: new Date() },
    });
    return updated.count === 1;
  }

  async markAllRead(userId: string): Promise<number> {
    const result = await this.prisma.notification.updateMany({
      where: { userId, readAt: null },
      data: { readAt: new Date() },
    });
    return result.count;
  }

  async unreadCount(userId: string): Promise<number> {
    return this.prisma.notification.count({
      where: { userId, readAt: null },
    });
  }
}
