import { ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { OrgStatus } from '../generated/prisma/enums.js';
import { OrganizationsService } from '../organizations/organizations.service.js';
import { UserSuspendedEvent } from '../events/domain-events.js';
import type { AdminUserQueryDto } from './dto/resolve-report.dto.js';
import type { AdminOrganizationQueryDto } from './dto/resolve-report.dto.js';
import type { SuspendUserDto } from './dto/suspend-user.dto.js';
import type { ResolveReportDto } from './dto/resolve-report.dto.js';
import type { AdminReportQueryDto } from './dto/resolve-report.dto.js';
import type { PaginationQueryDto } from '../common/dto/pagination.dto.js';
import { paginated } from '../common/utils/pagination.util.js';

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly events: EventEmitter2,
    private readonly organizations: OrganizationsService,
  ) {}

  async getUsers(dto: AdminUserQueryDto) {
    const where: Prisma.UserWhereInput = {};
    if (dto.role) where.role = dto.role;
    if (dto.suspended !== undefined) where.isSuspended = dto.suspended;

    const [items, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (dto.page - 1) * dto.limit,
        take: dto.limit,
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          isSuspended: true,
          suspendedUntil: true,
          noShowCount: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    return { data: items, meta: { total, page: dto.page, limit: dto.limit } };
  }

  async getUser(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isSuspended: true,
        suspendedUntil: true,
        noShowCount: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    if (!user) throw new Error('User not found');
    return user;
  }

  async suspend(userId: string, dto: SuspendUserDto): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new Error('User not found');
    if (user.role === 'ADMIN') {
      throw new ForbiddenException('Platform administrators cannot be suspended here');
    }

    const suspendedUntil =
      dto.suspendedUntil ??
      new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        isSuspended: true,
        suspendedUntil,
        suspensionReason: dto.reason,
      },
    });

    this.events.emit(
      'user.suspended',
      new UserSuspendedEvent(userId, dto.reason, suspendedUntil),
    );
  }

  async reactivate(userId: string): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        isSuspended: false,
        suspendedUntil: null,
        suspensionReason: null,
        noShowCount: 0,
      },
    });
  }

  async getOrganizations(dto: AdminOrganizationQueryDto) {
    const [items, total] = await Promise.all([
      this.prisma.organization.findMany({
        where: dto.status ? { status: dto.status } : undefined,
        orderBy: { createdAt: 'desc' },
        skip: (dto.page - 1) * dto.limit,
        take: dto.limit,
        include: { owner: { select: { id: true, name: true, email: true } } },
      }),
      this.prisma.organization.count({
        where: dto.status ? { status: dto.status } : undefined,
      }),
    ]);
    return { data: items, meta: { total, page: dto.page, limit: dto.limit } };
  }

  async review(
    organizationId: string,
    approved: boolean,
    note?: string,
  ) {
    return this.organizations.review(
      'ADMIN',
      organizationId,
      approved,
      note,
    );
  }

  async getReports(dto: AdminReportQueryDto) {
    const where = dto.status ? { status: dto.status } : {};
    const [items, total] = await Promise.all([
      this.prisma.report.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (dto.page - 1) * dto.limit,
        take: dto.limit,
      }),
      this.prisma.report.count({ where }),
    ]);
    return { data: items, meta: { total, page: dto.page, limit: dto.limit } };
  }

  async resolveReport(reportId: string, dto: ResolveReportDto) {
    const report = await this.prisma.report.update({
      where: { id: reportId },
      data: {
        status: dto.status,
        resolutionNote: dto.resolutionNote ?? null,
        resolvedById: 'ADMIN',
        resolvedAt: new Date(),
      },
    });
    return report;
  }

  async getMetrics() {
    const [
      totalUsers,
      totalListings,
      totalClaims,
      pendingOrganizations,
      openReports,
      impactAggregate,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.listing.count(),
      this.prisma.claim.count(),
      this.prisma.organization.count({
        where: { status: OrgStatus.PENDING },
      }),
      this.prisma.report.count({ where: { status: 'OPEN' } }),
      this.prisma.impactRecord.aggregate({
        _sum: { kgSaved: true, mealsSaved: true, co2Avoided: true },
      }),
    ]);

    return {
      totalUsers,
      totalListings,
      totalClaims,
      pendingOrganizations,
      openReports,
      kgSaved: Number(impactAggregate._sum.kgSaved ?? 0),
      mealsSaved: Number(impactAggregate._sum.mealsSaved ?? 0),
      co2Avoided: Number(impactAggregate._sum.co2Avoided ?? 0),
    };
  }
}


