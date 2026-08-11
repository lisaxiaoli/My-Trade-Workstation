import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ChecklistService, type ChecklistResponse } from './checklist.service';
import { CreateChecklistDto } from './dto/create-checklist.dto';
import { QueryChecklistDto } from './dto/query-checklist.dto';
import { DeleteModuleDto } from './dto/delete-module.dto';
import { UpdateChecklistModuleDto } from './dto/update-checklist-module.dto';

@Controller('checklists')
export class ChecklistController {
  constructor(private readonly checklistService: ChecklistService) {}

  @Get()
  findAll(@Query() query: QueryChecklistDto): Promise<ChecklistResponse[]> {
    return this.checklistService.findAll(query.tagId);
  }

  @Post()
  create(@Body() dto: CreateChecklistDto): Promise<ChecklistResponse[]> {
    return this.checklistService.create(dto);
  }

  @Put('modules')
  updateModule(
    @Body() dto: UpdateChecklistModuleDto,
  ): Promise<ChecklistResponse[]> {
    return this.checklistService.updateModule(dto);
  }

  @Delete('modules')
  async removeModule(
    @Body() dto: DeleteModuleDto,
  ): Promise<{ deletedCount: number }> {
    const deletedCount = await this.checklistService.removeModule(
      dto.moduleName,
      dto.tagId,
    );
    return { deletedCount };
  }

  @Patch(':id/check-points/:index/important')
  toggleCheckPointImportant(
    @Param('id') id: string,
    @Param('index', ParseIntPipe) index: number,
  ): Promise<ChecklistResponse> {
    return this.checklistService.toggleCheckPointImportant(id, index);
  }

  @Delete(':id/check-points/:index')
  removeCheckPoint(
    @Param('id') id: string,
    @Param('index', ParseIntPipe) index: number,
  ): Promise<ChecklistResponse | null> {
    return this.checklistService.removeCheckPoint(id, index);
  }

  @Delete(':id')
  async remove(@Param('id') id: string): Promise<{ success: true }> {
    await this.checklistService.remove(id);
    return { success: true };
  }
}
