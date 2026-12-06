import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MulterModule } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { FilesController } from './files.controller.js';
import { FilesService } from './files.service.js';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

@Module({
  imports: [
    MulterModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        storage: memoryStorage(),
        limits: {
          fileSize: config.getOrThrow<number>('uploads.maxSizeBytes'),
          files: 1,
        },
        fileFilter: (
          _request: unknown,
          file: Express.Multer.File,
          callback: (error: Error | null, acceptFile: boolean) => void,
        ) => {
          if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
            callback(
              new Error('Only JPEG, PNG, WebP and GIF images are allowed'),
              false,
            );
            return;
          }
          callback(null, true);
        },
      }),
    }),
  ],
  controllers: [FilesController],
  providers: [FilesService],
})
export class FilesModule {}
