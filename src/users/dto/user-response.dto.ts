import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { OrgStatus, OrgType, Role } from '../../generated/prisma/enums.js';

export class OrganizationSummaryDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Hope Kitchen' })
  name!: string;

  @ApiProperty({ enum: OrgType })
  type!: OrgType;

  @ApiProperty({ enum: OrgStatus })
  status!: OrgStatus;
}

export class UserResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Amina Yusuf' })
  name!: string;

  @ApiProperty({ example: 'amina@example.com' })
  email!: string;

  @ApiProperty({ enum: Role })
  role!: Role;

  @ApiPropertyOptional({ example: '+254700000000', nullable: true })
  phone!: string | null;

  @ApiPropertyOptional({ example: -1.2921, nullable: true })
  latitude!: number | null;

  @ApiPropertyOptional({ example: 36.8219, nullable: true })
  longitude!: number | null;

  @ApiProperty({ example: 10 })
  radiusKm!: number;

  @ApiProperty({ type: [String], example: ['VEGETARIAN'] })
  dietaryPrefs!: string[];

  @ApiProperty()
  emailNotifs!: boolean;

  @ApiProperty()
  inAppNotifs!: boolean;

  @ApiProperty()
  isSuspended!: boolean;

  @ApiPropertyOptional({ type: String, format: 'date-time', nullable: true })
  suspendedUntil!: Date | null;

  @ApiProperty({ example: 0 })
  noShowCount!: number;

  @ApiPropertyOptional({ type: OrganizationSummaryDto, nullable: true })
  organization!: OrganizationSummaryDto | null;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: Date;
}

export class UserSummaryDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Amina Yusuf' })
  name!: string;

  @ApiProperty({ enum: Role })
  role!: Role;

  @ApiPropertyOptional({ example: 'Hope Kitchen', nullable: true })
  organizationName!: string | null;
}

export class PublicUserProfileDto extends UserSummaryDto {
  @ApiProperty({ example: 4.8 })
  averageRating!: number;

  @ApiProperty({ example: 12 })
  reviewCount!: number;

  @ApiPropertyOptional({ type: OrganizationSummaryDto, nullable: true })
  organization!: OrganizationSummaryDto | null;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: Date;
}

