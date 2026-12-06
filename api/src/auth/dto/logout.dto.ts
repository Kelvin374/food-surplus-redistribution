import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsJWT, IsOptional, IsString } from 'class-validator';

export class LogoutDto {
  @ApiPropertyOptional({
    description:
      'Optional refresh token. If omitted, all active refresh tokens for the user are revoked.',
  })
  @IsOptional()
  @IsString()
  @IsJWT()
  refreshToken?: string;
}
