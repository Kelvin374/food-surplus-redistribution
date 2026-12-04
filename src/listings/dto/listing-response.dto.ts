import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  FoodCategory,
  FoodUnit,
  ListingStatus,
} from '../../generated/prisma/enums.js';
import type { OrganizationSummaryDto } from '../../users/dto/user-response.dto.js';
import type { UserSummaryDto } from '../../users/dto/user-response.dto.js';

export class ListingResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  donorId!: string;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  organizationId!: string | null;

  @ApiProperty({ example: 'Fresh sourdough loaves' })
  title!: string;

  @ApiPropertyOptional({ nullable: true })
  description!: string | null;

  @ApiProperty({ enum: FoodCategory })
  category!: FoodCategory;

  @ApiProperty({ example: 12.5 })
  quantity!: number;

  @ApiProperty({ example: 7.5 })
  quantityLeft!: number;

  @ApiProperty({ enum: FoodUnit })
  unit!: FoodUnit;

  @ApiProperty({ type: [String] })
  dietaryTags!: string[];

  @ApiProperty({ type: [String] })
  allergens!: string[];

  @ApiPropertyOptional({ nullable: true })
  photoUrl!: string | null;

  @ApiProperty({ example: -1.2921 })
  latitude!: number;

  @ApiProperty({ example: 36.8219 })
  longitude!: number;

  @ApiPropertyOptional({ nullable: true })
  address!: string | null;

  @ApiPropertyOptional({ nullable: true })
  pickupInstructions!: string | null;

  @ApiProperty({ type: String, format: 'date-time' })
  pickupStart!: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  pickupEnd!: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  expiresAt!: Date;

  @ApiProperty({ enum: ListingStatus })
  status!: ListingStatus;

  @ApiProperty()
  isRecurring!: boolean;

  @ApiPropertyOptional({ nullable: true })
  recurringCron!: string | null;

  @ApiPropertyOptional({ type: String, format: 'date-time', nullable: true })
  recurringUntil!: Date | null;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: Date;

  @ApiPropertyOptional({
    description: 'Distance from the search point, when a geo search is used',
    example: 1234.5,
    nullable: true,
  })
  distanceMeters!: number | null;

  @ApiProperty({ type: Object })
  donor!: UserSummaryDto;

  @ApiPropertyOptional({ type: Object, nullable: true })
  organization!: OrganizationSummaryDto | null;
}

