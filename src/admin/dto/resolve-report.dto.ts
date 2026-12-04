import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsDateString, IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { OrgStatus, ReportStatus, Role } from '../../generated/prisma/enums.js';
import { PaginationQueryDto } from '../../common/dto/pagination.dto.js';

export class SuspendUserDto {
  @ApiProperty({ example: 'Repeated unexcused no-shows' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(2000)
  reason!: string;

  @ApiPropertyOptional({
    example: 7,
    description: 'Days until the suspension automatically lifts',
  })
  @IsOptional()
  @IsBoolean()
  autoLift?: boolean;

  @ApiPropertyOptional({ example: 7 })
  @IsOptional()
  @IsDateString()
  suspendedUntil?: Date;
}

export class AdminUserQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: Role })
  @IsOptional()
  @IsEnum(Role)
  role?: Role;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  suspended?: boolean;
}

export class AdminOrganizationQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: OrgStatus })
  @IsOptional()
  @IsEnum(OrgStatus)
  status?: OrgStatus;
}

export class AdminReportQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: ReportStatus })
  @IsOptional()
  @IsEnum(ReportStatus)
  status?: ReportStatus;
}

export class ResolveReportDto {
  @ApiProperty({ enum: ReportStatus, default: ReportStatus.RESOLVED })
  @IsEnum(ReportStatus)
  status!: ReportStatus;

  @ApiPropertyOptional({ maxLength: 2000 })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  resolutionNote?: string;
}

