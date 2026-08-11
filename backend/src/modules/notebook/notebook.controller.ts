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
import { NotebookService } from './notebook.service';
import { CreateNotebookDto } from './dto/create-notebook.dto';
import { EnsureNotebookByTitleDto } from './dto/ensure-notebook-by-title.dto';
import { QueryNotebookDto } from './dto/query-notebook.dto';
import { UpdateNotebookDto } from './dto/update-notebook.dto';
import {
  NotebookBacklinkListResult,
  NotebookDetail,
  NotebookGraphResult,
  NotebookListResult,
} from './notebook.types';

@Controller('notebooks')
export class NotebookController {
  constructor(private readonly notebookService: NotebookService) {}

  @Get()
  findAll(@Query() query: QueryNotebookDto): Promise<NotebookListResult> {
    return this.notebookService.findAll(query);
  }

  @Get('graph')
  getGraph(): Promise<NotebookGraphResult> {
    return this.notebookService.getGraph();
  }

  @Post('ensure-by-title')
  ensureByTitle(@Body() dto: EnsureNotebookByTitleDto): Promise<NotebookDetail> {
    return this.notebookService.ensureByTitle(dto);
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
