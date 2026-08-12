import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, PromptTemplate, Tag } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { CreatePromptTemplateDto } from './dto/create-prompt-template.dto';
import { UpdatePromptTemplateDto } from './dto/update-prompt-template.dto';
import { PromptTemplateVariableDto } from './dto/prompt-template-variable.dto';

export interface PromptTemplateVariable {
  key: string;
  label: string;
  sample?: string;
}

export interface PromptTemplateResponse {
  id: string;
  title: string;
  sourceText: string;
  templateBody: string;
  variables: PromptTemplateVariable[];
  tagId: string;
  createdAt: Date;
  updatedAt: Date;
  tag: Tag;
}

type PromptTemplateWithTag = PromptTemplate & { tag: Tag };

const PLACEHOLDER_RE = /\{\{\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*\}\}/g;
const TAG_TYPE = 'prompt-template';

@Injectable()
export class PromptTemplateService {
  private readonly logger = new Logger(PromptTemplateService.name);

  constructor(private readonly prisma: PrismaService) {}

  async findAll(tagId?: string): Promise<PromptTemplateResponse[]> {
    const list = await this.prisma.promptTemplate.findMany({
      where: tagId ? { tagId } : undefined,
      include: { tag: true },
      orderBy: [{ updatedAt: 'desc' }],
    });
    return list.map((item) => this.toResponse(item));
  }

  async findOne(id: string): Promise<PromptTemplateResponse> {
    const item = await this.prisma.promptTemplate.findUnique({
      where: { id },
      include: { tag: true },
    });
    if (!item) {
      throw new NotFoundException('提示词模板不存在');
    }
    return this.toResponse(item);
  }

  async create(dto: CreatePromptTemplateDto): Promise<PromptTemplateResponse> {
    await this.ensurePromptTag(dto.tagId);
    const variables = this.normalizeVariables(dto.variables);
    this.validateTemplateConsistency(dto.templateBody, variables);

    const created = await this.prisma.promptTemplate.create({
      data: {
        title: dto.title.trim(),
        sourceText: dto.sourceText.trim(),
        templateBody: dto.templateBody,
        variables: variables as unknown as Prisma.InputJsonValue,
        tagId: dto.tagId,
      },
      include: { tag: true },
    });

    this.logger.log(`[PromptTemplate] 创建模板 → ${created.title} (${created.id})`);
    return this.toResponse(created);
  }

  async update(
    id: string,
    dto: UpdatePromptTemplateDto,
  ): Promise<PromptTemplateResponse> {
    const existing = await this.ensureExists(id);

    if (dto.tagId !== undefined) {
      await this.ensurePromptTag(dto.tagId);
    }

    const nextTitle = dto.title !== undefined ? dto.title.trim() : existing.title;
    const nextSource =
      dto.sourceText !== undefined ? dto.sourceText.trim() : existing.sourceText;
    const nextBody =
      dto.templateBody !== undefined ? dto.templateBody : existing.templateBody;
    const nextVariables =
      dto.variables !== undefined
        ? this.normalizeVariables(dto.variables)
        : this.parseVariables(existing.variables);

    if (!nextTitle) {
      throw new BadRequestException('标题不能为空');
    }
    if (!nextSource) {
      throw new BadRequestException('原始提示词不能为空');
    }
    if (!nextBody.trim()) {
      throw new BadRequestException('模板正文不能为空');
    }

    this.validateTemplateConsistency(nextBody, nextVariables);

    const updated = await this.prisma.promptTemplate.update({
      where: { id },
      data: {
        title: nextTitle,
        sourceText: nextSource,
        templateBody: nextBody,
        variables: nextVariables as unknown as Prisma.InputJsonValue,
        ...(dto.tagId !== undefined ? { tagId: dto.tagId } : {}),
      },
      include: { tag: true },
    });

    this.logger.log(`[PromptTemplate] 更新模板 → ${updated.title} (${updated.id})`);
    return this.toResponse(updated);
  }

  async remove(id: string): Promise<void> {
    const existing = await this.ensureExists(id);
    await this.prisma.promptTemplate.delete({ where: { id } });
    this.logger.log(`[PromptTemplate] 删除模板 → ${existing.title} (${id})`);
  }

  private async ensureExists(id: string): Promise<PromptTemplate> {
    const existing = await this.prisma.promptTemplate.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException('提示词模板不存在');
    }
    return existing;
  }

  private async ensurePromptTag(tagId: string): Promise<Tag> {
    const tag = await this.prisma.tag.findUnique({ where: { id: tagId } });
    if (!tag) {
      throw new NotFoundException('标签不存在');
    }
    if (tag.type !== TAG_TYPE) {
      throw new BadRequestException('标签类型必须为 prompt-template');
    }
    return tag;
  }

  private normalizeVariables(
    variables: PromptTemplateVariableDto[],
  ): PromptTemplateVariable[] {
    const keys = new Set<string>();
    const result: PromptTemplateVariable[] = [];

    for (const item of variables) {
      const key = item.key.trim();
      const label = item.label.trim();
      if (!key || !label) {
        throw new BadRequestException('变量 key 与名称不能为空');
      }
      if (keys.has(key)) {
        throw new BadRequestException(`变量 key 重复：${key}`);
      }
      keys.add(key);

      const sample = item.sample?.trim();
      result.push({
        key,
        label,
        ...(sample ? { sample } : {}),
      });
    }

    return result;
  }

  private validateTemplateConsistency(
    templateBody: string,
    variables: PromptTemplateVariable[],
  ): void {
    const declared = new Set(variables.map((item) => item.key));
    const used = this.extractPlaceholderKeys(templateBody);

    for (const key of used) {
      if (!declared.has(key)) {
        throw new BadRequestException(`模板中的变量 {{${key}}} 未在变量列表中声明`);
      }
    }
    for (const key of declared) {
      if (!used.has(key)) {
        throw new BadRequestException(`变量 ${key} 未在模板正文中出现`);
      }
    }
  }

  private extractPlaceholderKeys(templateBody: string): Set<string> {
    const keys = new Set<string>();
    PLACEHOLDER_RE.lastIndex = 0;
    let match: RegExpExecArray | null = PLACEHOLDER_RE.exec(templateBody);
    while (match) {
      keys.add(match[1]);
      match = PLACEHOLDER_RE.exec(templateBody);
    }
    return keys;
  }

  private parseVariables(value: Prisma.JsonValue): PromptTemplateVariable[] {
    if (!Array.isArray(value)) {
      return [];
    }
    const result: PromptTemplateVariable[] = [];
    for (const item of value) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        continue;
      }
      const record = item as Record<string, unknown>;
      const key = typeof record.key === 'string' ? record.key : '';
      const label = typeof record.label === 'string' ? record.label : '';
      if (!key || !label) {
        continue;
      }
      const sample =
        typeof record.sample === 'string' ? record.sample : undefined;
      result.push({
        key,
        label,
        ...(sample ? { sample } : {}),
      });
    }
    return result;
  }

  private toResponse(item: PromptTemplateWithTag): PromptTemplateResponse {
    return {
      id: item.id,
      title: item.title,
      sourceText: item.sourceText,
      templateBody: item.templateBody,
      variables: this.parseVariables(item.variables),
      tagId: item.tagId,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
      tag: item.tag,
    };
  }
}
