import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { ReportStatus, ReportTarget } from '../../generated/prisma/enums.js';

export class CreateReportDto {
  @ApiProperty({ enum: ReportTarget, description: 'Reported target kind' })
  @IsIn([ReportTarget.LISTING, ReportTarget.USER])
  targetType!: ReportTarget;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  targetId!: string;

  @ApiProperty({ example: 'Expired pickup code' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(2000)
  reason!: string;

  @ApiPropertyOptional({ maxLength: 5000 })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  details?: string;
}

export class ResolveReportDto {
  @ApiProperty({ enum: ReportStatus, default: ReportStatus.RESOLVED })
  @IsIn([ReportStatus.RESOLVED, ReportStatus.DISMISSED])
  status!: ReportStatus;

  @ApiPropertyOptional({ maxLength: 2000 })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  resolutionNote?: string;
}

