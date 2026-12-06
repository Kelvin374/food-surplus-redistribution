import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';
import {
  DIETARY_TAGS,
  normalizeTag,
} from '../../common/constants/dietary.constants.js';

export class UpdateProfileDto {
  @ApiPropertyOptional({ example: 'Amina Yusuf', minLength: 2, maxLength: 120 })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name?: string;

  @ApiPropertyOptional({
    example: '+254700000000',
    nullable: true,
    description: 'Set to null to remove the phone number',
  })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  phone?: string | null;

  @ApiPropertyOptional({ example: -1.2921 })
  @ValidateIf((dto: UpdateProfileDto) => dto.latitude !== undefined)
  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude?: number;

  @ApiPropertyOptional({ example: 36.8219 })
  @ValidateIf((dto: UpdateProfileDto) => dto.longitude !== undefined)
  @Type(() => Number)
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude?: number;

  @ApiPropertyOptional({ example: 10, minimum: 0.1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0.1)
  @Max(100)
  radiusKm?: number;

  @ApiPropertyOptional({
    type: [String],
    enum: DIETARY_TAGS,
    example: ['VEGETARIAN', 'NUT_FREE'],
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

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  emailNotifs?: boolean;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  inAppNotifs?: boolean;
}
