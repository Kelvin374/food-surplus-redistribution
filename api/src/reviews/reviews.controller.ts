import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { AuthUser } from '../common/types/auth-user.js';
import { ReviewsService } from './reviews.service.js';
import { CreateReviewDto } from './dto/create-review.dto.js';
import { CreateReportDto, ResolveReportDto } from './dto/create-report.dto.js';
import { ReviewResponseDto } from './dto/review-response.dto.js';
import { PaginationQueryDto } from '../common/dto/pagination.dto.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import type { PaginatedResult } from '../common/utils/pagination.util.js';

@ApiTags('Reviews')
@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @ApiBearerAuth('bearer')
  @UseGuards(AuthGuard('jwt'))
  @Post()
  @ApiCreatedResponse({ type: ReviewResponseDto })
  create(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateReviewDto,
  ) {
    return this.reviewsService.create(user, dto);
  }

  @ApiBearerAuth('bearer')
  @Get('users/:id')
  @ApiOperation({ summary: 'List public reviews for a user' })
  @ApiOkResponse({ type: ReviewResponseDto, isArray: true })
  listByUser(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Query() dto: PaginationQueryDto,
  ): Promise<PaginatedResult<ReviewResponseDto>> {
    return this.reviewsService.listByUser(user, dto.page, dto.limit);
  }

  @ApiBearerAuth('bearer')
  @Post('reports')
  @ApiCreatedResponse()
  @ApiUnauthorizedResponse()
  createReport(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateReportDto,
  ) {
    return this.reviewsService.createReport(
      userId,
      dto.targetType,
      dto.targetId,
      dto.reason,
      dto.details,
    );
  }

  @ApiBearerAuth('bearer')
  @Patch('reports/:id/resolve')
  @ApiOperation({ summary: 'Resolve or dismiss a report (admin)' })
  @ApiNoContentResponse()
  @ApiUnauthorizedResponse()
  resolveReport(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: ResolveReportDto,
  ) {
    return this.reviewsService.resolveReport(userId, id, dto.status, dto.resolutionNote);
  }
}
