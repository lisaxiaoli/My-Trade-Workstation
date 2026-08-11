import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import { NotebookFolderService } from './notebook-folder.service';
import { CreateNotebookFolderDto } from './dto/create-notebook-folder.dto';
import { UpdateNotebookFolderDto } from './dto/update-notebook-folder.dto';
import { NotebookFolderItem } from './notebook-folder.types';

@Controller('notebook-folders')
export class NotebookFolderController {
  constructor(private readonly notebookFolderService: NotebookFolderService) {}

  @Get()
  findAll(): Promise<NotebookFolderItem[]> {
    return this.notebookFolderService.findAll();
  }

  @Post()
  create(@Body() dto: CreateNotebookFolderDto): Promise<NotebookFolderItem> {
    return this.notebookFolderService.create(dto);
  }

  @Put(':id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateNotebookFolderDto,
  ): Promise<NotebookFolderItem> {
    return this.notebookFolderService.update(id, dto);
  }

  @Delete(':id')
  async remove(@Param('id') id: string): Promise<{ success: true }> {
    await this.notebookFolderService.remove(id);
    return { success: true };
  }
}
