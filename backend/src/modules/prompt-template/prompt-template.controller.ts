import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UploadedFile,
  UseInterceptors,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import {
  PromptTemplateService,
  type PromptTemplateResponse,
} from './prompt-template.service';
import {
  ArkPromptExtractService,
  type ExtractedPromptTemplate,
} from './ark-prompt-extract.service';
import { CreatePromptTemplateDto } from './dto/create-prompt-template.dto';
import { UpdatePromptTemplateDto } from './dto/update-prompt-template.dto';
import { QueryPromptTemplateDto } from './dto/query-prompt-template.dto';
import { AutoFormatPromptDto } from './dto/auto-format-prompt.dto';

const HARD_LIMIT_BYTES = 10 * 1024 * 1024;

@Controller('prompt-templates')
export class PromptTemplateController {
  constructor(
    private readonly promptTemplateService: PromptTemplateService,
    private readonly arkPromptExtractService: ArkPromptExtractService,
  ) {}

  @Get()
  findAll(
    @Query() query: QueryPromptTemplateDto,
  ): Promise<PromptTemplateResponse[]> {
    return this.promptTemplateService.findAll(query.tagId);
  }

  @Post('extract-from-image')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: HARD_LIMIT_BYTES, files: 1 },
    }),
  )
  extractFromImage(
    @UploadedFile() file: Express.Multer.File | undefined,
  ): Promise<ExtractedPromptTemplate> {
    if (!file) {
      throw new BadRequestException('请选择要上传的图片');
    }
    return this.arkPromptExtractService.extractFromImage(file);
  }

  @Post('auto-format')
  autoFormat(@Body() dto: AutoFormatPromptDto): Promise<ExtractedPromptTemplate> {
    return this.arkPromptExtractService.autoFormatFromText(dto.sourceText);
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<PromptTemplateResponse> {
    return this.promptTemplateService.findOne(id);
  }

  @Post()
  create(
    @Body() dto: CreatePromptTemplateDto,
  ): Promise<PromptTemplateResponse> {
    return this.promptTemplateService.create(dto);
  }

  @Put(':id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdatePromptTemplateDto,
  ): Promise<PromptTemplateResponse> {
    return this.promptTemplateService.update(id, dto);
  }

  @Delete(':id')
  async remove(@Param('id') id: string): Promise<{ success: true }> {
    await this.promptTemplateService.remove(id);
    return { success: true };
  }
}
