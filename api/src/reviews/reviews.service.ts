import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  Prisma,
} from '../generated/prisma/client.js';
import { Review, ReportStatus } from '../generated/prisma/client.js';
import { AuthUser } from '../common/types/auth-user.js';
import {
  paginated,
  type PaginatedResult,
} from '../common/utils/pagination.util.js';
import { CreateReviewDto } from './dto/create-review.dto.js';
import type { ReviewResponseDto } from './dto/review-response.dto.js';

@Injectable()
export class ReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    user: AuthUser,
    dto: CreateReviewDto,
  ): Promise<ReviewResponseDto> {
    const claim = await this.prisma.claim.findUnique({
      where: { id: dto.claimId },
      include: { listing: { include: { donor: { include: { organization: true } } } } },
    });
    if (!claim || claim.status !== 'COMPLETED') {
      throw new NotFoundException('Only completed claims can be reviewed');
    }

    if (
      user.id !== claim.receiverId &&
      user.id !== claim.listing.donorId
    ) {
      throw new ForbiddenException(
        'Only the receiver or donor involved in this claim can review it',
      );
    }

    const revieweeId =
      user.id === claim.receiverId
        ? claim.listing.donorId
        : claim.receiverId;

    const review = await this.prisma.review.upsert({
      where: { claimId_reviewerId: { claimId: dto.claimId, reviewerId: user.id } },
      create: {
        claimId: dto.claimId,
        reviewerId: user.id,
        revieweeId,
        rating: dto.rating,
        comment: dto.comment,
      },
      update: {
        rating: dto.rating,
        comment: dto.comment,
      },
    });

    return {
      id: review.id,
      claimId: review.claimId,
      reviewerId: review.reviewerId,
      revieweeId: review.revieweeId,
      rating: review.rating,
      comment: review.comment,
      createdAt: review.createdAt,
      updatedAt: review.updatedAt,
    };
  }

  async listByUser(
    user: AuthUser,
    page: number,
    limit: number,
  ): Promise<PaginatedResult<ReviewResponseDto>> {
    const [items, total] = await Promise.all([
      this.prisma.review.findMany({
        where: { revieweeId: user.id },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.review.count({ where: { revieweeId: user.id } }),
    ]);

    return {
      items: items.map((item) => this.toDto(item)),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
        hasNextPage: page < Math.ceil(total / limit),
        hasPreviousPage: page > 1,
      },
    };
  }

  async getAverage(userId: string): Promise<{ averageRating: number; reviewCount: number }> {
    const aggregate = await this.prisma.review.aggregate({
      where: { revieweeId: userId },
      _avg: { rating: true },
      _count: { _all: true },
    });
    return {
      averageRating: Number(aggregate._avg.rating ?? 0),
      reviewCount: aggregate._count._all,
    };
  }

  async createReport(
    reporterId: string,
    targetType: 'LISTING' | 'USER',
    targetId: string,
    reason: string,
    details?: string,
  ) {
    const target = await (targetType === 'LISTING'
      ? this.prisma.listing.findUnique({
          where: { id: targetId },
          select: { id: true },
        })
      : this.prisma.user.findUnique({
          where: { id: targetId },
          select: { id: true },
        }));
    if (!target) throw new NotFoundException('Reported target not found');

    return this.prisma.report.create({
      data: {
        reporterId,
        targetType,
        targetId,
        reason,
        details,
      },
    });
  }

  async resolveReport(
    adminId: string,
    reportId: string,
    status: ReportStatus,
    resolutionNote?: string,
  ) {
    const report = await this.prisma.report.update({
      where: { id: reportId },
      data: {
        status,
        resolutionNote: resolutionNote ?? null,
        resolvedById: adminId,
        resolvedAt: new Date(),
      },
      include: {
        reporter: { select: { id: true, name: true } },
        resolvedBy: { select: { id: true, name: true } },
      },
    });
    return report;
  }

  private toDto(review: Review): ReviewResponseDto {
    return {
      id: review.id,
      claimId: review.claimId,
      reviewerId: review.reviewerId,
      revieweeId: review.revieweeId,
      rating: review.rating,
      comment: review.comment,
      createdAt: review.createdAt,
      updatedAt: review.updatedAt,
    };
  }
}
