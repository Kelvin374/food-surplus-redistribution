import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class SuspendUserDto {
  @ApiProperty({ example: 'Repeated unexcused no-shows' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(2000)
  reason!: string;

  @ApiPropertyOptional({ example: 7 })
  @IsOptional()
  @IsDateString()
  suspendedUntil?: Date;
}
