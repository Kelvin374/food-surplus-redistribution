import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { OrgStatus, OrgType } from '../../generated/prisma/enums.js';
import type { UserSummaryDto } from '../../users/dto/user-response.dto.js';

export class OrganizationResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  ownerId!: string;

  @ApiProperty({ example: 'Hope Kitchen' })
  name!: string;

  @ApiProperty({ enum: OrgType })
  type!: OrgType;

  @ApiPropertyOptional({ nullable: true })
  registrationNumber!: string | null;

  @ApiPropertyOptional({ nullable: true })
  description!: string | null;

  @ApiPropertyOptional({ nullable: true })
  address!: string | null;

  @ApiPropertyOptional({ nullable: true })
  contactEmail!: string | null;

  @ApiPropertyOptional({ nullable: true })
  contactPhone!: string | null;

  @ApiPropertyOptional({ nullable: true })
  website!: string | null;

  @ApiPropertyOptional({ nullable: true })
  documentUrl!: string | null;

  @ApiProperty({ enum: OrgStatus })
  status!: OrgStatus;

  @ApiPropertyOptional({ nullable: true })
  reviewNote!: string | null;

  @ApiPropertyOptional({ type: String, format: 'date-time', nullable: true })
  reviewedAt!: Date | null;

  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  reviewedById!: string | null;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: Date;

  @ApiPropertyOptional({ type: Object, nullable: true })
  owner?: UserSummaryDto;
}

export class PublicOrganizationDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Hope Kitchen' })
  name!: string;

  @ApiProperty({ enum: OrgType })
  type!: OrgType;

  @ApiPropertyOptional({ nullable: true })
  description!: string | null;

  @ApiPropertyOptional({ nullable: true })
  address!: string | null;

  @ApiPropertyOptional({ nullable: true })
  website!: string | null;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: Date;
}

