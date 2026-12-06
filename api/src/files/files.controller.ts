import {
  Controller,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiCreatedResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { FilesService } from './files.service.js';
import {
  UploadFileQueryDto,
  UploadFileResponseDto,
} from './dto/upload-file.dto.js';

@ApiTags('Files')
@ApiBearerAuth('bearer')
@Controller('files')
export class FilesController {
  constructor(private readonly filesService: FilesService) {}

  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    description: 'JPEG, PNG, WebP or GIF. Maximum 5 MB by default.',
    schema: {
      type: 'object',
      required: ['file'],
      properties: {
        file: { type: 'string', format: 'binary' },
      },
    },
  })
  @ApiOperation({ summary: 'Upload a validated image' })
  @ApiCreatedResponse({ type: UploadFileResponseDto })
  @ApiBadRequestResponse({ description: 'Missing, oversized or invalid image' })
  upload(
    @UploadedFile() file: Express.Multer.File | undefined,
    @Query() query: UploadFileQueryDto,
  ): Promise<UploadFileResponseDto> {
    return this.filesService.uploadImage(file, query.folder);
  }
}
