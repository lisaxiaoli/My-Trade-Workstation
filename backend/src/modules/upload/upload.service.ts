import {
  BadRequestException,
  Injectable,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { isAbsolute, join } from 'node:path';
import { UploadImageResult } from './upload.types';

const ALLOWED_MIME_TYPES: ReadonlySet<string> = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const MIME_EXTENSION_MAP: Readonly<Record<string, string>> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

@Injectable()
export class UploadService implements OnModuleInit {
  private readonly logger = new Logger(UploadService.name);
  private notebooksDir = '';
  private baseUrl = '/uploads/notebooks';
  private maxSizeBytes = 5 * 1024 * 1024;

  constructor(private readonly configService: ConfigService) {}

  async onModuleInit(): Promise<void> {
    this.maxSizeBytes = this.resolveMaxSize();
    this.baseUrl = this.normalizeBaseUrl(
      this.configService.get<string>('UPLOAD_BASE_URL') ?? '/uploads/notebooks',
    );
    this.notebooksDir = join(this.resolveUploadRoot(), 'notebooks');
    await mkdir(this.notebooksDir, { recursive: true });
    this.logger.log(
      `[Upload] 初始化完成 → dir=${this.notebooksDir}, maxSize=${this.maxSizeBytes}, baseUrl=${this.baseUrl}`,
    );
  }

  getUploadRoot(): string {
    return this.resolveUploadRoot();
  }

  async saveNotebookImage(file: Express.Multer.File): Promise<UploadImageResult> {
    if (!file) {
      throw new BadRequestException('请选择要上传的图片');
    }

    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      throw new BadRequestException('仅支持 JPEG、PNG、WebP、GIF 图片');
    }

    if (file.size > this.maxSizeBytes) {
      const maxMb = (this.maxSizeBytes / (1024 * 1024)).toFixed(1);
      throw new BadRequestException(`图片大小不能超过 ${maxMb}MB`);
    }

    const extension = MIME_EXTENSION_MAP[file.mimetype];
    if (!extension) {
      throw new BadRequestException('不支持的图片类型');
    }

    const filename = `${randomUUID()}${extension}`;
    const absolutePath = join(this.notebooksDir, filename);
    await writeFile(absolutePath, file.buffer);

    const result: UploadImageResult = {
      url: `${this.baseUrl}/${filename}`,
      filename,
      originalName: file.originalname,
      size: file.size,
      mimeType: file.mimetype,
    };

    const fingerprint = createHash('sha1').update(file.buffer).digest('hex').slice(0, 8);
    this.logger.log(
      `[Upload] 上传笔记本图片 → ${filename} (${file.size}B, ${file.mimetype}, ${fingerprint})`,
    );

    return result;
  }

  private resolveUploadRoot(): string {
    const configured = this.configService.get<string>('UPLOAD_DIR') ?? 'uploads';
    return isAbsolute(configured) ? configured : join(process.cwd(), configured);
  }

  private resolveMaxSize(): number {
    const raw = this.configService.get<string>('UPLOAD_MAX_SIZE');
    if (!raw) {
      return 5 * 1024 * 1024;
    }
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      this.logger.warn(`[Upload] UPLOAD_MAX_SIZE 无效(${raw})，回退 5MB`);
      return 5 * 1024 * 1024;
    }
    return Math.floor(parsed);
  }

  private normalizeBaseUrl(baseUrl: string): string {
    const trimmed = baseUrl.trim().replace(/\/+$/, '');
    return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  }
}
