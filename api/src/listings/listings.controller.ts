import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { ListingsService } from './listings.service.js';
import {
  CancelListingDto,
  CreateListingDto,
  MyListingsQueryDto,
  SearchListingsDto,
  UpdateListingDto,
} from './dto/listing.dto.js';
import { ListingResponseDto } from './dto/listing-response.dto.js';
import { Public } from '../common/decorators/public.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Role } from '../generated/prisma/enums.js';
import type { AuthUser } from '../common/types/auth-user.js';
import type { PaginatedResult } from '../common/utils/pagination.util.js';

@ApiTags('Listings')
@Controller('listings')
export class ListingsController {
  constructor(private readonly listingsService: ListingsService) {}

  @Public()
  @Get()
  @ApiOperation({
    summary: 'Search available surplus food near a point',
    description:
      'Uses PostGIS ST_DWithin for a radius search. Results are sorted by distance, ' +
      'expiry or newest first and cached for a short time in Redis.',
  })
  @ApiOkResponse({ type: ListingResponseDto, isArray: true })
  search(
    @Query() dto: SearchListingsDto,
  ): Promise<PaginatedResult<ListingResponseDto>> {
    return this.listingsService.search(dto);
  }

  @ApiBearerAuth('bearer')
  @Roles(Role.DONOR)
  @Get('mine')
  @ApiOperation({ summary: 'List my own listings' })
  @ApiOkResponse({ type: ListingResponseDto, isArray: true })
  mine(
    @CurrentUser('id') userId: string,
    @Query() dto: MyListingsQueryDto,
  ): Promise<PaginatedResult<ListingResponseDto>> {
    return this.listingsService.myListings(userId, dto);
  }

  @ApiBearerAuth('bearer')
  @Roles(Role.DONOR)
  @Post()
  @ApiOperation({
    summary: 'Publish a food surplus listing',
    description:
      'The donor must own an APPROVED organization. The database trigger keeps the ' +
      'PostGIS geography column in sync with latitude/longitude.',
  })
  @ApiCreatedResponse({ type: ListingResponseDto })
  create(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateListingDto,
  ): Promise<ListingResponseDto> {
    return this.listingsService.create(userId, dto);
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Get a listing by id' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: ListingResponseDto })
  getById(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ListingResponseDto> {
    return this.listingsService.getById(id);
  }

  @ApiBearerAuth('bearer')
  @Roles(Role.DONOR)
  @Patch(':id')
  @ApiOperation({
    summary: 'Update one of my listings',
    description:
      'Quantity cannot fall below the amount already claimed. Pickup and expiry ' +
      'timestamps are re-validated together.',
  })
  @ApiOkResponse({ type: ListingResponseDto })
  update(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateListingDto,
  ): Promise<ListingResponseDto> {
    return this.listingsService.update(userId, id, dto);
  }

  @ApiBearerAuth('bearer')
  @Roles(Role.DONOR, Role.ADMIN)
  @Delete(':id')
  @ApiOperation({
    summary: 'Cancel a listing and release all active claims',
  })
  @ApiOkResponse({ description: 'Listing cancelled' })
  cancel(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CancelListingDto,
  ): Promise<{ message: string; cancelledClaims: number }> {
    return this.listingsService.cancel(user, id, dto.reason);
  }
}
