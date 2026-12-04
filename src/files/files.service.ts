import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary } from 'cloudinary';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { UploadFileResponseDto } from './dto/upload-file.dto.js';
import type { UploadFolder } from './dto/upload-file.dto.js';

interface DetectedImage {
  mimeType: string;
  extension: string;
}

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/**
 * Detects images from file bytes rather than trusting the client-provided
 * Content-Type. SVG is intentionally rejected (script injection risk).
 */
function detectImage(buffer: Buffer): DetectedImage | null {
  if (buffer.length < 12) return null;

  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mimeType: 'image/jpeg', extension: 'jpg' };
  }
  if (buffer.subarray(0, 8).equals(PNG_SIGNATURE)) {
    return { mimeType: 'image/png', extension: 'png' };
  }
  const ascii = buffer.subarray(0, 12).toString('ascii');
  if (ascii.startsWith('GIF87a') || ascii.startsWith('GIF89a')) {
    return { mimeType: 'image/gif', extension: 'gif' };
  }
  if (ascii.startsWith('RIFF') && ascii.slice(8, 12) === 'WEBP') {
    return { mimeType: 'image/webp', extension: 'webp' };
  }
  return null;
}

@Injectable()
export class FilesService {
  private readonly logger = new Logger(FilesService.name);
  private readonly cloudinaryEnabled: boolean;
  private readonly maxSizeBytes: number;
  private readonly baseUrl: string;

  constructor(private readonly config: ConfigService) {
    const cloudName = config.get<string>('cloudinary.cloudName') ?? '';
    const apiKey = config.get<string>('cloudinary.apiKey') ?? '';
    const apiSecret = config.get<string>('cloudinary.apiSecret') ?? '';

    this.cloudinaryEnabled = Boolean(cloudName && apiKey && apiSecret);
    this.maxSizeBytes = config.getOrThrow<number>('uploads.maxSizeBytes');
    this.baseUrl = config.getOrThrow<string>('app.baseUrl').replace(/\/+$/, '');

    if (this.cloudinaryEnabled) {
      cloudinary.config({
        cloud_name: cloudName,
        api_key: apiKey,
        api_secret: apiSecret,
        secure: true,
      });
      this.logger.log('Cloudinary uploads enabled');
    } else {
      this.logger.warn(
        'Cloudinary is not configured; uploads are stored locally in ./uploads (development only)',
      );
    }
  }

  async uploadImage(
    file: Express.Multer.File | undefined,
    folder: UploadFolder,
  ): Promise<UploadFileResponseDto> {
    if (!file) {
      throw new BadRequestException('file is required (multipart field "file")');
    }
    if (file.size <= 0 || file.size > this.maxSizeBytes) {
      throw new BadRequestException(
        `Image must be between 1 byte and ${this.maxSizeBytes} bytes`,
      );
    }

    const detected = detectImage(file.buffer);
    if (!detected) {
      throw new BadRequestException(
        'Unsupported image. Allowed types: JPEG, PNG, WebP, GIF',
      );
    }

    const safeFolder = folder.replaceAll(/[^a-z0-9-]/gi, '');

    if (this.cloudinaryEnabled) {
      const uploaded = await this.uploadToCloudinary(file.buffer, safeFolder);
      return {
        url: uploaded.secureUrl,
        provider: 'cloudinary',
        mimeType: detected.mimeType,
        size: file.size,
        publicId: uploaded.publicId,
      };
    }

    const filename = `${randomUUID()}.${detected.extension}`;
    const directory = join(process.cwd(), 'uploads', safeFolder);
    await mkdir(directory, { recursive: true });
    await writeFile(join(directory, filename), file.buffer);

    return {
      url: `${this.baseUrl}/uploads/${safeFolder}/${filename}`,
      provider: 'local',
      mimeType: detected.mimeType,
      size: file.size,
    };
  }

  private uploadToCloudinary(
    buffer: Buffer,
    folder: string,
  ): Promise<{ secureUrl: string; publicId: string }> {
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: `food-surplus/${folder}`,
          resource_type: 'image',
          unique_filename: true,
          overwrite: false,
        },
        (error, result) => {
          if (error || !result) {
            this.logger.error(
              `Cloudinary upload failed: ${error?.message ?? 'unknown error'}`,
            );
            reject(
              new BadRequestException(
                'The image could not be uploaded; please try again',
              ),
            );
            return;
          }
          resolve({ secureUrl: result.secure_url, publicId: result.public_id });
        },
      );
      stream.end(buffer);
    });
  }
}
