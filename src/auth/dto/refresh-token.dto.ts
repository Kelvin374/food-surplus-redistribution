import { ApiProperty } from '@nestjs/swagger';
import { IsJWT, IsString } from 'class-validator';

export class RefreshTokenDto {
  @ApiProperty({
    description: 'The refresh token returned by login/register/refresh',
  })
  @IsString()
  @IsJWT()
  refreshToken!: string;
}
