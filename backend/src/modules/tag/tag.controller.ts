import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { TagService } from './tag.service';
import { CreateTagDto } from './dto/create-tag.dto';
import { QueryTagDto } from './dto/query-tag.dto';
import { Tag } from '@prisma/client';

@Controller('tags')
export class TagController {
  constructor(private readonly tagService: TagService) {}

  @Get()
  findAll(@Query() query: QueryTagDto): Promise<Tag[]> {
    return this.tagService.findAll(query.type);
  }

  @Post()
  create(@Body() dto: CreateTagDto): Promise<Tag> {
    return this.tagService.create(dto);
  }
}
