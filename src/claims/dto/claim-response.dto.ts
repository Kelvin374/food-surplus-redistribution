import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ClaimStatus,
  FoodUnit,
  ListingStatus,
} from '../../generated/prisma/enums.js';
import type { UserSummaryDto } from '../../users/dto/user-response.dto.js';

export class ClaimListingSummaryDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  title!: string;

  @ApiProperty({ enum: FoodUnit })
  unit!: FoodUnit;

  @ApiProperty({ enum: ListingStatus })
  status!: ListingStatus;

  @ApiProperty({ type: String, format: 'date-time' })
  pickupStart!: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  pickupEnd!: Date;

  @ApiPropertyOptional({ nullable: true })
  address!: string | null;
}

export class ClaimResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  listingId!: string;

  @ApiProperty({ format: 'uuid' })
  receiverId!: string;

  @ApiProperty({ example: 2.5 })
  quantity!: number;

  @ApiProperty({ enum: ClaimStatus })
  status!: ClaimStatus;

  @ApiProperty({
    example: 'X4T9',
    description: 'Last four characters of the pickup code for display',
  })
  pickupCodeLast4!: string;

  @ApiPropertyOptional({
    example: 'K7M2P9QX4T',
    description:
      'Plaintext pickup code. Returned only to the receiver on claim creation or code rotation.',
    nullable: true,
  })
  pickupCode?: string;

  @ApiPropertyOptional({
    description: 'Data URL containing a QR code for the pickup code',
    nullable: true,
  })
  pickupQrDataUrl?: string;

  @ApiPropertyOptional({ nullable: true })
  note!: string | null;

  @ApiProperty({ type: String, format: 'date-time' })
  expiresAt!: Date;

  @ApiPropertyOptional({ type: String, format: 'date-time', nullable: true })
  confirmedAt!: Date | null;

  @ApiPropertyOptional({ type: String, format: 'date-time', nullable: true })
  completedAt!: Date | null;

  @ApiPropertyOptional({ type: String, format: 'date-time', nullable: true })
  cancelledAt!: Date | null;

  @ApiPropertyOptional({ nullable: true })
  cancellationReason!: string | null;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: Date;

  @ApiProperty({ type: ClaimListingSummaryDto })
  listing!: ClaimListingSummaryDto;

  @ApiProperty({ type: Object })
  receiver!: UserSummaryDto;
}

