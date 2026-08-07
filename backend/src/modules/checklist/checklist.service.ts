import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Checklist, Prisma, Tag } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateChecklistDto } from './dto/create-checklist.dto';
import { UpdateChecklistModuleDto } from './dto/update-checklist-module.dto';

export interface ChecklistResponse {
  id: string;
  tagId: string;
  moduleName: string;
  fieldName: string;
  checkPoints: string[];
  createdAt: Date;
  tag: Tag;
}

type ChecklistWithTag = Checklist & { tag: Tag };

@Injectable()
export class ChecklistService {
  private readonly logger = new Logger(ChecklistService.name);

  constructor(private readonly prisma: PrismaService) {}

  async findAll(tagId?: string): Promise<ChecklistResponse[]> {
    const list = await this.prisma.checklist.findMany({
      where: tagId ? { tagId } : undefined,
      include: { tag: true },
      orderBy: [{ moduleName: 'asc' }, { createdAt: 'asc' }],
    });
    return list.map((item) => this.toResponse(item));
  }

  async create(dto: CreateChecklistDto): Promise<ChecklistResponse[]> {
    const tag = await this.prisma.tag.findUnique({
      where: { id: dto.tagId },
    });

    if (!tag) {
      throw new NotFoundException('标签不存在');
    }

    const created = await this.prisma.$transaction(
      dto.fields.map((field) =>
        this.prisma.checklist.create({
          data: {
            tagId: dto.tagId,
            moduleName: dto.moduleName,
            fieldName: field.fieldName,
            checkPoints: field.checkPoints as Prisma.InputJsonValue,
          },
          include: { tag: true },
        }),
      ),
    );

    this.logger.log(
      `[Checklist] 创建清单 → ${dto.moduleName}（${created.length} 个字段）`,
    );
    return created.map((item) => this.toResponse(item));
  }

  async updateModule(dto: UpdateChecklistModuleDto): Promise<ChecklistResponse[]> {
    const tag = await this.prisma.tag.findUnique({
      where: { id: dto.tagId },
    });

    if (!tag) {
      throw new NotFoundException('标签不存在');
    }

    const existing = await this.prisma.checklist.findMany({
      where: {
        tagId: dto.originalTagId,
        moduleName: dto.originalModuleName,
      },
    });

    if (existing.length === 0) {
      throw new NotFoundException('未找到可编辑的模块清单');
    }

    const existingIds = new Set(existing.map((item) => item.id));
    const payloadIds = new Set(
      dto.fields.map((field) => field.id).filter((id): id is string => !!id),
    );

    for (const id of payloadIds) {
      if (!existingIds.has(id)) {
        throw new NotFoundException(`字段 ${id} 不属于该模块`);
      }
    }

    const idsToDelete = existing
      .map((item) => item.id)
      .filter((id) => !payloadIds.has(id));

    const updated = await this.prisma.$transaction(async (tx) => {
      if (idsToDelete.length > 0) {
        await tx.checklist.deleteMany({
          where: { id: { in: idsToDelete } },
        });
      }

      const results: ChecklistWithTag[] = [];

      for (const field of dto.fields) {
        if (field.id) {
          const item = await tx.checklist.update({
            where: { id: field.id },
            data: {
              tagId: dto.tagId,
              moduleName: dto.moduleName,
              fieldName: field.fieldName,
              checkPoints: field.checkPoints as Prisma.InputJsonValue,
            },
            include: { tag: true },
          });
          results.push(item);
        } else {
          const item = await tx.checklist.create({
            data: {
              tagId: dto.tagId,
              moduleName: dto.moduleName,
              fieldName: field.fieldName,
              checkPoints: field.checkPoints as Prisma.InputJsonValue,
            },
            include: { tag: true },
          });
          results.push(item);
        }
      }

      return results;
    });

    this.logger.log(
      `[Checklist] 编辑模块 → ${dto.originalModuleName} → ${dto.moduleName}（${updated.length} 个字段）`,
    );
    return updated.map((item) => this.toResponse(item));
  }

  async remove(id: string): Promise<void> {
    const existing = await this.prisma.checklist.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('清单字段不存在');
    }

    await this.prisma.checklist.delete({ where: { id } });
    this.logger.log(
      `[Checklist] 删除字段 → ${existing.moduleName}/${existing.fieldName}`,
    );
  }

  async removeModule(moduleName: string, tagId?: string): Promise<number> {
    const result = await this.prisma.checklist.deleteMany({
      where: {
        moduleName,
        ...(tagId ? { tagId } : {}),
      },
    });

    if (result.count === 0) {
      throw new NotFoundException('未找到可删除的模块清单');
    }

    this.logger.log(
      `[Checklist] 删除模块 → ${moduleName}${tagId ? ` (tagId=${tagId})` : ''}，共 ${result.count} 条`,
    );
    return result.count;
  }

  async removeCheckPoint(id: string, index: number): Promise<ChecklistResponse | null> {
    const existing = await this.prisma.checklist.findUnique({
      where: { id },
      include: { tag: true },
    });

    if (!existing) {
      throw new NotFoundException('清单字段不存在');
    }

    const points = this.parseCheckPoints(existing.checkPoints);
    if (index < 0 || index >= points.length) {
      throw new NotFoundException('检查要点不存在');
    }

    const nextPoints = points.filter((_, i) => i !== index);

    // 删除最后一条要点时，同步删除该字段
    if (nextPoints.length === 0) {
      await this.prisma.checklist.delete({ where: { id } });
      this.logger.log(
        `[Checklist] 删除最后要点并移除字段 → ${existing.moduleName}/${existing.fieldName}`,
      );
      return null;
    }

    const updated = await this.prisma.checklist.update({
      where: { id },
      data: { checkPoints: nextPoints as Prisma.InputJsonValue },
      include: { tag: true },
    });

    this.logger.log(
      `[Checklist] 删除要点 → ${existing.moduleName}/${existing.fieldName} #${index}`,
    );
    return this.toResponse(updated);
  }

  private toResponse(item: ChecklistWithTag): ChecklistResponse {
    return {
      id: item.id,
      tagId: item.tagId,
      moduleName: item.moduleName,
      fieldName: item.fieldName,
      checkPoints: this.parseCheckPoints(item.checkPoints),
      createdAt: item.createdAt,
      tag: item.tag,
    };
  }

  private parseCheckPoints(value: Prisma.JsonValue): string[] {
    if (!Array.isArray(value)) {
      return [];
    }
    return value.filter((item): item is string => typeof item === 'string');
  }
}
