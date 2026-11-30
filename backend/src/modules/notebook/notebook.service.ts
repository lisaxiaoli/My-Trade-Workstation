import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  extractPlainTextFromTiptap,
  normalizeTiptapContent,
  EMPTY_TIPTAP_DOC,
} from '../../common/utils/tiptap-plain-text';
import { PrismaService } from '../../prisma/prisma.service';
import { buildNotebookBacklinkItems } from './notebook-backlink.util';
import { loadNotebookGraph } from './notebook-graph.util';
import {
  extractNotebookHeadings,
  ensureNotebookHeadingIds,
  type NotebookHeadingSummary,
} from './notebook-heading.util';
import {
  rebuildNotebookOutboundLinks,
  syncInboundNotebookLinkTitles,
} from './notebook-link.util';
import {
  notebookInclude,
  toNotebookListItem,
  toResolvedNotebookDetail,
} from './notebook-mapper.util';
import {
  assertNotebookTags,
  normalizeNotebookTagIds,
  resolveNotebookFolderId,
} from './notebook-validate.util';
import { CreateNotebookDto } from './dto/create-notebook.dto';
import { EnsureNotebookByTitleDto } from './dto/ensure-notebook-by-title.dto';
import { QueryNotebookDto } from './dto/query-notebook.dto';
import { UpdateNotebookDto } from './dto/update-notebook.dto';
import {
  NotebookBacklinkListResult,
  NotebookDetail,
  NotebookGraphResult,
  NotebookHeadingListResult,
  NotebookListResult,
} from './notebook.types';

export const UNCATEGORIZED_FOLDER_QUERY = 'uncategorized';

@Injectable()
export class NotebookService {
  private readonly logger = new Logger(NotebookService.name);

  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: QueryNotebookDto): Promise<NotebookListResult> {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const sortBy = query.sortBy ?? 'updatedAt';
    const sortOrder = query.sortOrder ?? 'desc';
    const keyword = query.keyword?.trim();
    const where: Prisma.NotebookWhereInput = {};

    if (keyword) {
      where.OR = [
        { title: { contains: keyword } },
        { plainText: { contains: keyword } },
      ];
    }
    if (query.tagId) {
      where.tags = { some: { tagId: query.tagId } };
    }
    if (query.folderId === UNCATEGORIZED_FOLDER_QUERY) {
      where.folderId = null;
    } else if (query.folderId) {
      where.folderId = query.folderId;
    }

    const [total, rows] = await this.prisma.$transaction([
      this.prisma.notebook.count({ where }),
      this.prisma.notebook.findMany({
        where,
        include: notebookInclude,
        orderBy: [{ isPinned: 'desc' }, { [sortBy]: sortOrder }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return {
      items: rows.map((row) => toNotebookListItem(row)),
      total,
      page,
      pageSize,
    };
  }

  async findOne(id: string): Promise<NotebookDetail> {
    const notebook = await this.prisma.notebook.findUnique({
      where: { id },
      include: notebookInclude,
    });
    if (!notebook) {
      throw new NotFoundException('笔记不存在');
    }
    const content = await this.ensurePersistedHeadingIds(id, notebook.content);
    notebook.content = content as Prisma.JsonValue;
    return toResolvedNotebookDetail(this.prisma, notebook);
  }

  async getHeadings(id: string): Promise<NotebookHeadingListResult> {
    const notebook = await this.prisma.notebook.findUnique({
      where: { id },
      select: { id: true, title: true, content: true },
    });
    if (!notebook) {
      throw new NotFoundException('笔记不存在');
    }

    const content = await this.ensurePersistedHeadingIds(id, notebook.content);
    return {
      notebookId: notebook.id,
      notebookTitle: notebook.title,
      items: extractNotebookHeadings(content),
    };
  }

  async findBacklinks(id: string): Promise<NotebookBacklinkListResult> {
    const notebook = await this.prisma.notebook.findUnique({
      where: { id },
      select: { id: true, title: true },
    });
    if (!notebook) {
      throw new NotFoundException('笔记不存在');
    }

    const links = await this.prisma.notebookLink.findMany({
      where: { toId: id },
      include: {
        from: {
          select: {
            id: true,
            title: true,
            content: true,
            plainText: true,
            updatedAt: true,
          },
        },
      },
      orderBy: { from: { updatedAt: 'desc' } },
    });

    return {
      items: buildNotebookBacklinkItems(
        id,
        notebook.title,
        links.map((link) => link.from),
      ),
    };
  }

  async getGraph(): Promise<NotebookGraphResult> {
    return loadNotebookGraph(this.prisma);
  }

  async ensureByTitle(dto: EnsureNotebookByTitleDto): Promise<NotebookDetail> {
    const title = dto.title.trim();
    if (!title) {
      throw new BadRequestException('标题不能为空');
    }

    const existing = await this.prisma.notebook.findFirst({
      where: { title },
      include: notebookInclude,
    });
    if (existing) {
      this.logger.log(`[Notebook] 按标题复用笔记 → ${existing.title} (${existing.id})`);
      return toResolvedNotebookDetail(this.prisma, existing);
    }

    return this.create({
      title,
      content: { ...EMPTY_TIPTAP_DOC },
      folderId: dto.folderId,
    });
  }

  async create(dto: CreateNotebookDto): Promise<NotebookDetail> {
    const title = dto.title.trim();
    if (!title) {
      throw new BadRequestException('标题不能为空');
    }

    const tagIds = normalizeNotebookTagIds(dto.tagIds);
    await assertNotebookTags(this.prisma, tagIds);
    const folderId = await resolveNotebookFolderId(this.prisma, dto.folderId);

    let content: Record<string, unknown>;
    try {
      content = ensureNotebookHeadingIds(dto.content).content;
    } catch (error) {
      throw new BadRequestException(error instanceof Error ? error.message : '正文格式无效');
    }

    const created = await this.prisma.$transaction(async (tx) => {
      const row = await tx.notebook.create({
        data: {
          title,
          content: content as Prisma.InputJsonValue,
          plainText: extractPlainTextFromTiptap(content),
          isPinned: dto.isPinned ?? false,
          folderId,
          tags: { create: tagIds.map((tagId) => ({ tagId })) },
        },
        include: notebookInclude,
      });
      await rebuildNotebookOutboundLinks(tx, row.id, content);
      return row;
    });

    this.logger.log(`[Notebook] 创建笔记 → ${created.title} (${created.id})`);
    return toResolvedNotebookDetail(this.prisma, created);
  }

  async update(id: string, dto: UpdateNotebookDto): Promise<NotebookDetail> {
    const existing = await this.prisma.notebook.findUnique({
      where: { id },
      include: notebookInclude,
    });
    if (!existing) {
      throw new NotFoundException('笔记不存在');
    }

    if (dto.expectedUpdatedAt) {
      const expectedMs = new Date(dto.expectedUpdatedAt).getTime();
      if (Number.isNaN(expectedMs) || existing.updatedAt.getTime() !== expectedMs) {
        throw new ConflictException('笔记已被更新，请刷新后重试');
      }
    }

    const data: Prisma.NotebookUpdateInput = {};
    let normalizedContent: Record<string, unknown> | undefined;
    let nextTitle: string | undefined;
    if (dto.title !== undefined) {
      nextTitle = dto.title.trim();
      if (!nextTitle) {
        throw new BadRequestException('标题不能为空');
      }
      data.title = nextTitle;
    }
    if (dto.isPinned !== undefined) {
      data.isPinned = dto.isPinned;
    }
    if (dto.content !== undefined) {
      try {
        normalizedContent = ensureNotebookHeadingIds(dto.content).content;
      } catch (error) {
        throw new BadRequestException(error instanceof Error ? error.message : '正文格式无效');
      }
      data.content = normalizedContent as Prisma.InputJsonValue;
      data.plainText = extractPlainTextFromTiptap(normalizedContent);
    }
    if (dto.folderId !== undefined) {
      const folderId = await resolveNotebookFolderId(this.prisma, dto.folderId);
      data.folder = folderId
        ? { connect: { id: folderId } }
        : { disconnect: true };
    }

    const tagIds =
      dto.tagIds !== undefined ? normalizeNotebookTagIds(dto.tagIds) : undefined;
    if (tagIds) {
      await assertNotebookTags(this.prisma, tagIds);
    }

    const titleChanged = nextTitle !== undefined && nextTitle !== existing.title;

    const updated = await this.prisma.$transaction(async (tx) => {
      if (tagIds) {
        await tx.notebookTag.deleteMany({ where: { notebookId: id } });
        if (tagIds.length > 0) {
          await tx.notebookTag.createMany({
            data: tagIds.map((tagId) => ({ notebookId: id, tagId })),
          });
        }
      }
      const row = await tx.notebook.update({
        where: { id },
        data,
        include: notebookInclude,
      });
      if (normalizedContent) {
        await rebuildNotebookOutboundLinks(tx, id, normalizedContent);
      }
      if (titleChanged && nextTitle) {
        const synced = await syncInboundNotebookLinkTitles(tx, id, nextTitle);
        if (synced > 0) {
          this.logger.log(
            `[Notebook] 同步引用标题 → ${nextTitle} (${id})，影响 ${synced} 篇`,
          );
        }
      }
      return row;
    });

    this.logger.log(`[Notebook] 更新笔记 → ${updated.title} (${updated.id})`);
    return toResolvedNotebookDetail(this.prisma, updated);
  }

  async remove(id: string): Promise<void> {
    const existing = await this.prisma.notebook.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('笔记不存在');
    }
    await this.prisma.notebook.delete({ where: { id } });
    this.logger.log(`[Notebook] 删除笔记 → ${existing.title} (${id})`);
  }

  private async ensurePersistedHeadingIds(
    notebookId: string,
    content: Prisma.JsonValue,
  ): Promise<Record<string, unknown>> {
    const { content: nextContent, changed } = ensureNotebookHeadingIds(content);
    if (!changed) {
      return nextContent;
    }

    await this.prisma.notebook.update({
      where: { id: notebookId },
      data: {
        content: nextContent as Prisma.InputJsonValue,
        plainText: extractPlainTextFromTiptap(nextContent),
      },
    });
    this.logger.log(`[Notebook] 补齐标题锚点 → ${notebookId}`);
    return nextContent;
  }
}
