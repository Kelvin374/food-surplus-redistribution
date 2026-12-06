import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsNotEmpty, IsNumber, IsOptional, Max, Min, ValidateIf } from 'class-validator';
import type { ImpactRecord } from '../../generated/prisma/client.js';

export class ImpactResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  claimId!: string;

  @ApiProperty({ format: 'uuid' })
  donorId!: string;

  @ApiProperty({ format: 'uuid' })
  receiverId!: string;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  listingId!: string | null;

  @ApiProperty({ example: 4.5 })
  kgSaved!: number;

  @ApiProperty({ example: 11 })
  mealsSaved!: number;

  @ApiProperty({ example: 11.25 })
  co2Avoided!: number;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: Date;
}

export class ImpactSummaryDto {
  @ApiProperty({ example: 12 })
  totalDonations!: number;

  @ApiProperty({ example: 54.2 })
  totalKgSaved!: number;

  @ApiProperty({ example: 135 })
  totalMealsSaved!: number;

  @ApiProperty({ example: 135.5 })
  totalCo2Avoided!: number;

  @ApiProperty({ type: String, format: 'date-time' })
  firstDonationAt!: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  lastDonationAt!: Date;
}

