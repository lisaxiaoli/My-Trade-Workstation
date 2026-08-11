import {
  BadRequestException,
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { UploadService } from './upload.service';
import { UploadImageResult } from './upload.types';

const HARD_LIMIT_BYTES = 10 * 1024 * 1024;

@Controller('uploads')
export class UploadController {
  constructor(private readonly uploadService: UploadService) {}

  @Post()
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: HARD_LIMIT_BYTES, files: 1 },
    }),
  )
  async uploadImage(
    @UploadedFile() file: Express.Multer.File | undefined,
  ): Promise<UploadImageResult> {
    if (!file) {
      throw new BadRequestException('请选择要上传的图片');
    }
    return this.uploadService.saveNotebookImage(file);
  }
}
