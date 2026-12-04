import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ClaimsService } from './claims.service.js';
import {
  CancelClaimDto,
  ClaimQueryDto,
  CompleteClaimDto,
  CreateClaimDto,
} from './dto/create-claim.dto.js';
import { ClaimResponseDto } from './dto/claim-response.dto.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Public } from '../common/decorators/public.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { AuthUser } from '../common/types/auth-user.js';
import { Role } from '../generated/prisma/enums.js';
import { paginated } from '../common/utils/pagination.util.js';
import type { PaginatedResult } from '../common/utils/pagination.util.js';

@ApiTags('Claims')
@Controller('claims')
export class ClaimsController {
  constructor(private readonly claimsService: ClaimsService) {}

  @Public()
  @Get()
  @ApiOperation({
    summary: 'List claims for the authenticated user, donor or admin',
    description:
      'Receivers see claims they made; donors see claims on their listings; admins see all claims.',
  })
  @ApiOkResponse({ type: ClaimResponseDto, isArray: true })
  list(
    @CurrentUser() user: AuthUser,
    @Query() dto: ClaimQueryDto,
  ): Promise<PaginatedResult<ClaimResponseDto>> {
    return this.claimsService.listMine(user, dto);
  }

  @ApiBearerAuth('bearer')
  @Roles(Role.RECEIVER, Role.ADMIN)
  @Post()
  @ApiCreatedResponse({ type: ClaimResponseDto })
  create(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateClaimDto,
  ): Promise<ClaimResponseDto> {
    return this.claimsService.create(userId, dto.listingId, dto);
  }

  @ApiBearerAuth('bearer')
  @Get(':id')
  @ApiOperation({ summary: 'Get one claim' })
  @ApiOkResponse({ type: ClaimResponseDto })
  getById(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ClaimResponseDto> {
    return this.claimsService.getById(user, id);
  }

  @ApiBearerAuth('bearer')
  @Roles(Role.DONOR, Role.ADMIN)
  @Post(':id/confirm')
  @ApiOperation({ summary: 'Confirm that the receiver picked up the food' })
  @ApiNoContentResponse()
  confirm(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ClaimResponseDto> {
    return this.claimsService.confirm(user, id);
  }

  @ApiBearerAuth('bearer')
  @Roles(Role.DONOR, Role.ADMIN)
  @Post(':id/complete')
  @ApiOperation({ summary: 'Complete a pickup using the claim pickup code' })
  @ApiNoContentResponse()
  complete(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CompleteClaimDto,
  ): Promise<ClaimResponseDto> {
    return this.claimsService.complete(user, id, dto);
  }

  @ApiBearerAuth('bearer')
  @Roles(Role.RECEIVER, Role.DONOR, Role.ADMIN)
  @Post(':id/cancel')
  @ApiOperation({ summary: 'Cancel a pending or confirmed claim' })
  @ApiNoContentResponse()
  cancel(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CancelClaimDto,
  ): Promise<ClaimResponseDto> {
    return this.claimsService.cancel(user, id, dto);
  }

  @ApiBearerAuth('bearer')
  @Roles(Role.RECEIVER, Role.DONOR, Role.ADMIN)
  @Post(':id/rotate')
  @ApiOperation({ summary: 'Rotate the pickup code for a claim' })
  @ApiNoContentResponse()
  rotate(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<{
    pickupCode: string;
    pickupQrDataUrl?: string;
  }> {
    return this.claimsService.rotatePickupCode(user, id);
  }
}
