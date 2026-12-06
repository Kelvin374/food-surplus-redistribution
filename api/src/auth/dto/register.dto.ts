import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsEmail,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { Role } from '../../generated/prisma/enums.js';
import {
  DIETARY_TAGS,
  normalizeTag,
} from '../../common/constants/dietary.constants.js';
import { normalizeEmail } from '../../common/utils/crypto.util.js';

const SELF_REGISTER_ROLES = [Role.DONOR, Role.RECEIVER, Role.VOLUNTEER] as const;

export class RegisterDto {
  @ApiProperty({ example: 'Amina Yusuf', minLength: 2, maxLength: 120 })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name!: string;

  @ApiProperty({ example: 'amina@example.com' })
  @Transform(({ value }) =>
    typeof value === 'string' ? normalizeEmail(value) : value,
  )
  @IsEmail()
  @MaxLength(255)
  email!: string;

  @ApiProperty({
    example: 'StrongPass1',
    minLength: 8,
    description: 'At least 8 characters and must contain a letter and a number',
  })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  @Matches(/^(?=.*[A-Za-z])(?=.*\d).+$/, {
    message: 'password must contain at least one letter and one number',
  })
  password!: string;

  @ApiProperty({ enum: SELF_REGISTER_ROLES, example: Role.DONOR })
  @IsIn(SELF_REGISTER_ROLES)
  role!: Role;

  @ApiPropertyOptional({ example: '+254700000000' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  phone?: string;

  @ApiPropertyOptional({ example: -1.2921 })
  @ValidateIf((dto: RegisterDto) => dto.latitude !== undefined)
  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  latitude?: number;

  @ApiPropertyOptional({ example: 36.8219 })
  @ValidateIf((dto: RegisterDto) => dto.longitude !== undefined)
  @Type(() => Number)
  @IsNumber()
  @Min(-180)
  longitude?: number;

  @ApiPropertyOptional({ example: 10, minimum: 0.1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0.1)
  radiusKm?: number;

  @ApiPropertyOptional({
    type: [String],
    enum: DIETARY_TAGS,
    example: ['VEGETARIAN'],
  })
  @IsOptional()
  @Transform(({ value }) =>
    Array.isArray(value)
      ? value.map((item: unknown) =>
          typeof item === 'string' ? normalizeTag(item) : item,
        )
      : value,
  )
  @IsArray()
  @ArrayMaxSize(20)
  @IsIn(DIETARY_TAGS, { each: true })
  dietaryPrefs?: string[];
}

