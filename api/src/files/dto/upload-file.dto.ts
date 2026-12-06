import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';

export const UPLOAD_FOLDERS = ['proof', 'listings', 'avatars', 'misc'] as const;
export type UploadFolder = (typeof UPLOAD_FOLDERS)[number];

export class UploadFileQueryDto {
  @ApiPropertyOptional({
    enum: UPLOAD_FOLDERS,
    default: 'misc',
    description: 'Logical folder for the uploaded asset',
  })
  @IsOptional()
  @IsIn(UPLOAD_FOLDERS)
  folder: UploadFolder = 'misc';
}

export class UploadFileResponseDto {
  @ApiProperty({ example: 'https://cdn.example.com/food-surplus/listings/abc.jpg' })
  url!: string;

  @ApiProperty({ enum: ['cloudinary', 'local'] })
  provider!: 'cloudinary' | 'local';

  @ApiProperty({ example: 'image/jpeg' })
  mimeType!: string;

  @ApiProperty({ example: 184320 })
  size!: number;

  @ApiPropertyOptional({ nullable: true })
  publicId?: string;
}
