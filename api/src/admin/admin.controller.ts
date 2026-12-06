import { Body, Controller, Get, Param, Patch, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { AdminService } from './admin.service.js';
import {
  AdminOrganizationQueryDto,
  AdminReportQueryDto,
  AdminUserQueryDto,
} from './dto/resolve-report.dto.js';
import { SuspendUserDto } from './dto/suspend-user.dto.js';
import { ResolveReportDto } from './dto/resolve-report.dto.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { AuthUser } from '../common/types/auth-user.js';
import { Role } from '../generated/prisma/enums.js';

@ApiTags('Admin')
@Roles(Role.ADMIN)
@UseGuards(AuthGuard('jwt'))
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @ApiBearerAuth('bearer')
  @Get('users')
  @ApiOperation({ summary: 'List users with optional filters' })
  @ApiOkResponse()
  getUsers(@Query() dto: AdminUserQueryDto) {
    return this.adminService.getUsers(dto);
  }

  @ApiBearerAuth('bearer')
  @Get('users/:id')
  @ApiOperation({ summary: 'Get a user for moderation' })
  @ApiOkResponse()
  getUser(@Param('id') id: string) {
    return this.adminService.getUser(id);
  }

  @ApiBearerAuth('bearer')
  @Patch('users/:id/suspend')
  @ApiOperation({ summary: 'Suspend a user' })
  @ApiNoContentResponse()
  suspend(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: SuspendUserDto,
  ) {
    return this.adminService.suspend(id, dto);
  }

  @ApiBearerAuth('bearer')
  @Patch('users/:id/reactivate')
  @ApiOperation({ summary: 'Reactivate a suspended user' })
  @ApiNoContentResponse()
  reactivate(@Param('id') id: string) {
    return this.adminService.reactivate(id);
  }

  @ApiBearerAuth('bearer')
  @Get('organizations')
  @ApiOperation({ summary: 'List organizations, optionally filtered by status' })
  @ApiOkResponse()
  getOrganizations(@Query() dto: AdminOrganizationQueryDto) {
    return this.adminService.getOrganizations(dto);
  }

  @ApiBearerAuth('bearer')
  @Patch('organizations/:id/review')
  @ApiOperation({ summary: 'Review and approve or reject an organization' })
  @ApiNoContentResponse()
  review(
    @Body() body: { approved: boolean; note?: string },
    @Param('id') id: string,
  ) {
    return this.adminService.review(id, body.approved, body.note);
  }

  @ApiBearerAuth('bearer')
  @Get('reports')
  @ApiOperation({ summary: 'List reports' })
  @ApiOkResponse()
  getReports(@Query() dto: AdminReportQueryDto) {
    return this.adminService.getReports(dto);
  }

  @ApiBearerAuth('bearer')
  @Patch('reports/:id/resolve')
  @ApiOperation({ summary: 'Resolve or dismiss a report' })
  @ApiNoContentResponse()
  resolveReport(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: ResolveReportDto,
  ) {
    return this.adminService.resolveReport(id, dto);
  }

  @ApiBearerAuth('bearer')
  @Get('metrics')
  @ApiOperation({ summary: 'Platform moderation metrics' })
  @ApiOkResponse()
  getMetrics() {
    return this.adminService.getMetrics();
  }
}

