import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  MinLength,
} from 'class-validator';
import { OrgType } from '../../generated/prisma/enums.js';
import { normalizeEmail } from '../../common/utils/crypto.util.js';

export class CreateOrganizationDto {
  @ApiProperty({ example: 'Hope Kitchen' })
  @IsString()
  @MinLength(2)
  @MaxLength(180)
  name!: string;

  @ApiProperty({ enum: OrgType, example: OrgType.FOOD_BANK })
  @IsEnum(OrgType)
  type!: OrgType;

  @ApiPropertyOptional({ example: 'REG-2026-0042' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  registrationNumber?: string;

  @ApiPropertyOptional({
    example: 'Community kitchen serving 300 meals per day.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @ApiPropertyOptional({ example: '12 Market Street, Nairobi' })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  address?: string;

  @ApiPropertyOptional({ example: 'contact@hopekitchen.org' })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? normalizeEmail(value) : value,
  )
  @IsEmail()
  @MaxLength(255)
  contactEmail?: string;

  @ApiPropertyOptional({ example: '+254711000000' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  contactPhone?: string;

  @ApiPropertyOptional({ example: 'https://hopekitchen.org' })
  @IsOptional()
  @IsUrl({ require_protocol: true })
  @MaxLength(300)
  website?: string;

  @ApiProperty({
    example: 'https://res.cloudinary.com/demo/image/upload/proof.pdf',
    description:
      'Proof document URL returned by POST /files/upload (certificate, registration paper, etc.)',
  })
  @IsUrl({ require_protocol: true })
  @MaxLength(500)
  documentUrl!: string;
}

export class UpdateOrganizationDto extends PartialType(CreateOrganizationDto) {}

