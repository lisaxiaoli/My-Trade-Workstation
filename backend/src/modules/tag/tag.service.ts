import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateTagDto } from './dto/create-tag.dto';
import { Tag } from '@prisma/client';

@Injectable()
export class TagService {
  private readonly logger = new Logger(TagService.name);

  constructor(private readonly prisma: PrismaService) {}

  async findAll(type?: string): Promise<Tag[]> {
    return this.prisma.tag.findMany({
      where: type ? { type } : undefined,
      orderBy: [{ sort: 'asc' }, { createdAt: 'asc' }],
    });
  }

  async create(dto: CreateTagDto): Promise<Tag> {
    const tag = await this.prisma.tag.create({
      data: {
        name: dto.name,
        type: dto.type,
        sort: dto.sort ?? 0,
      },
    });

    this.logger.log(`[Tag] 创建标签 → ${tag.name} (${tag.type})`);
    return tag;
  }
}
