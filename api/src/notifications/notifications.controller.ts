import { Controller, Get, Param, Patch, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiNoContentResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { NotificationsService } from './notifications.service.js';
import { NotificationsQueryDto } from './dto/notifications-query.dto.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';

@ApiTags('Notifications')
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @ApiBearerAuth('bearer')
  @Get()
  @ApiOperation({ summary: 'List the authenticated user notifications' })
  list(
    @CurrentUser('id') userId: string,
    @Query() dto: NotificationsQueryDto,
  ) {
    return this.notifications.list(userId, dto);
  }

  @ApiBearerAuth('bearer')
  @Patch('read/:id')
  @ApiOperation({ summary: 'Mark one notification as read' })
  @ApiNoContentResponse()
  markRead(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
  ) {
    return this.notifications.markRead(userId, id);
  }

  @ApiBearerAuth('bearer')
  @Patch('read-all')
  @ApiOperation({ summary: 'Mark all notifications as read' })
  @ApiNoContentResponse()
  markAllRead(@CurrentUser('id') userId: string): Promise<number> {
    return this.notifications.markAllRead(userId);
  }

  @ApiBearerAuth('bearer')
  @Get('unread-count')
  @ApiOperation({ summary: 'Get the unread notification count' })
  @ApiNoContentResponse()
  unreadCount(@CurrentUser('id') userId: string): Promise<number> {
    return this.notifications.unreadCount(userId);
  }
}
