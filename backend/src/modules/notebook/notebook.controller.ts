import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { NotebookAiService } from './notebook-ai.service';
import { NotebookService } from './notebook.service';
import { CreateNotebookDto } from './dto/create-notebook.dto';
import { EnsureNotebookByTitleDto } from './dto/ensure-notebook-by-title.dto';
import { QueryNotebookDto } from './dto/query-notebook.dto';
import { StructureNotebookTextDto } from './dto/structure-notebook-text.dto';
import { UpdateNotebookDto } from './dto/update-notebook.dto';
import {
  NotebookBacklinkListResult,
  NotebookDetail,
  NotebookGraphResult,
  NotebookHeadingListResult,
  NotebookListResult,
} from './notebook.types';
import type { StructureNotebookTextResult } from './notebook-ai.service';

@Controller('notebooks')
export class NotebookController {
  constructor(
    private readonly notebookService: NotebookService,
    private readonly notebookAiService: NotebookAiService,
  ) {}

  @Get()
  findAll(@Query() query: QueryNotebookDto): Promise<NotebookListResult> {
    return this.notebookService.findAll(query);
  }

  @Get('graph')
  getGraph(): Promise<NotebookGraphResult> {
    return this.notebookService.getGraph();
  }

  @Get(':id/headings')
  getHeadings(@Param('id') id: string): Promise<NotebookHeadingListResult> {
    return this.notebookService.getHeadings(id);
  }

  @Post('ensure-by-title')
  ensureByTitle(@Body() dto: EnsureNotebookByTitleDto): Promise<NotebookDetail> {
    return this.notebookService.ensureByTitle(dto);
  }

  @Post('ai-structure')
  aiStructure(
    @Body() dto: StructureNotebookTextDto,
  ): Promise<StructureNotebookTextResult> {
    return this.notebookAiService.structureText(dto.text);
  }

  @Get(':id/backlinks')
  findBacklinks(@Param('id') id: string): Promise<NotebookBacklinkListResult> {
    return this.notebookService.findBacklinks(id);
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<NotebookDetail> {
    return this.notebookService.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateNotebookDto): Promise<NotebookDetail> {
    return this.notebookService.create(dto);
  }

  @Put(':id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateNotebookDto,
  ): Promise<NotebookDetail> {
    return this.notebookService.update(id, dto);
  }

  @Delete(':id')
  async remove(@Param('id') id: string): Promise<{ success: true }> {
    await this.notebookService.remove(id);
    return { success: true };
  }
}
