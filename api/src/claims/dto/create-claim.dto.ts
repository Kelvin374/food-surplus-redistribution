import {
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { ClaimStatus } from '../../generated/prisma/enums.js';
import { PaginationQueryDto } from '../../common/dto/pagination.dto.js';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsUUID } from 'class-validator';

export class CreateClaimDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  listingId!: string;

  @ApiProperty({
    example: 2.5,
    minimum: 0.001,
    description: 'Amount to reserve from the listing quantityLeft',
  })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0.001)
  @Max(1_000_000)
  quantity!: number;

  @ApiPropertyOptional({
    example: 'Collecting for the evening shelter meal service.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;
}

export class CompleteClaimDto {
  @ApiProperty({
    example: 'K7M2P9QX4T',
    description: 'Pickup code shown to the receiver (case insensitive)',
  })
  @IsString()
  @Matches(/^[A-Za-z0-9-]{4,32}$/, {
    message: 'pickupCode must be 4-32 letters, digits or dashes',
  })
  pickupCode!: string;
}

export class CancelClaimDto {
  @ApiPropertyOptional({ example: 'Cannot reach the pickup point in time.' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  reason?: string;
}

export class ClaimQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: ClaimStatus })
  @IsOptional()
  @IsEnum(ClaimStatus)
  status?: ClaimStatus;
}

