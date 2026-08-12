import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Tag } from '@prisma/client';
import {
  DEFAULT_MORANDI_TAG_COLOR,
  resolveTagColor,
} from '../../common/constants/morandi-tag-colors';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateTagDto } from './dto/create-tag.dto';
import { UpdateTagDto } from './dto/update-tag.dto';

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
    const name = dto.name.trim();
    if (!name) {
      throw new BadRequestException('标签名称不能为空');
    }

    const tag = await this.prisma.tag.create({
      data: {
        name,
        type: dto.type.trim(),
        color: resolveTagColor(dto.color ?? DEFAULT_MORANDI_TAG_COLOR),
        sort: dto.sort ?? 0,
      },
    });

    this.logger.log(`[Tag] 创建标签 → ${tag.name} (${tag.type}) color=${tag.color}`);
    return tag;
  }

  async update(id: string, dto: UpdateTagDto): Promise<Tag> {
    await this.ensureExists(id);

    const data: { name?: string; color?: string; sort?: number } = {};
    if (dto.name !== undefined) {
      const name = dto.name.trim();
      if (!name) {
        throw new BadRequestException('标签名称不能为空');
      }
      data.name = name;
    }
    if (dto.color !== undefined) {
      data.color = resolveTagColor(dto.color);
    }
    if (dto.sort !== undefined) {
      data.sort = dto.sort;
    }

    const updated = await this.prisma.tag.update({
      where: { id },
      data,
    });

    this.logger.log(`[Tag] 更新标签 → ${updated.name} (${updated.id})`);
    return updated;
  }

  async remove(id: string): Promise<void> {
    const existing = await this.prisma.tag.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            checklists: true,
            notebookTags: true,
            promptTemplates: true,
          },
        },
      },
    });
    if (!existing) {
      throw new NotFoundException('标签不存在');
    }
    if (existing._count.checklists > 0) {
      throw new BadRequestException('该标签仍被自查清单使用，无法删除');
    }
    if (existing._count.promptTemplates > 0) {
      throw new BadRequestException('该标签仍被提示词模板使用，无法删除');
    }

    await this.prisma.tag.delete({ where: { id } });
    this.logger.log(
      `[Tag] 删除标签 → ${existing.name} (${id})，已解除笔记关联 ${existing._count.notebookTags} 条`,
    );
  }

  private async ensureExists(id: string): Promise<void> {
    const existing = await this.prisma.tag.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('标签不存在');
    }
  }
}
