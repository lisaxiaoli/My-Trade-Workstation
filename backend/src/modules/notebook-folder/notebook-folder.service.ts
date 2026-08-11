import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  DEFAULT_MORANDI_FOLDER_COLOR,
  resolveFolderColor,
} from '../../common/constants/morandi-tag-colors';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateNotebookFolderDto } from './dto/create-notebook-folder.dto';
import { UpdateNotebookFolderDto } from './dto/update-notebook-folder.dto';
import { NotebookFolderItem } from './notebook-folder.types';

@Injectable()
export class NotebookFolderService {
  private readonly logger = new Logger(NotebookFolderService.name);

  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<NotebookFolderItem[]> {
    const rows = await this.prisma.notebookFolder.findMany({
      orderBy: [{ sort: 'asc' }, { createdAt: 'asc' }],
      include: {
        _count: { select: { notebooks: true } },
      },
    });

    return rows.map((row) => this.toItem(row));
  }

  async create(dto: CreateNotebookFolderDto): Promise<NotebookFolderItem> {
    const name = dto.name.trim();
    if (!name) {
      throw new BadRequestException('分类名称不能为空');
    }

    const created = await this.prisma.notebookFolder.create({
      data: {
        name,
        color: dto.color ?? DEFAULT_MORANDI_FOLDER_COLOR,
        parentId: null,
        sort: dto.sort ?? 0,
      },
      include: {
        _count: { select: { notebooks: true } },
      },
    });

    this.logger.log(`[NotebookFolder] 创建分类 → ${created.name} (${created.id})`);
    return this.toItem(created);
  }

  async update(id: string, dto: UpdateNotebookFolderDto): Promise<NotebookFolderItem> {
    await this.ensureExists(id);

    const data: { name?: string; color?: string; sort?: number } = {};
    if (dto.name !== undefined) {
      const name = dto.name.trim();
      if (!name) {
        throw new BadRequestException('分类名称不能为空');
      }
      data.name = name;
    }
    if (dto.color !== undefined) {
      data.color = dto.color;
    }
    if (dto.sort !== undefined) {
      data.sort = dto.sort;
    }

    const updated = await this.prisma.notebookFolder.update({
      where: { id },
      data,
      include: {
        _count: { select: { notebooks: true } },
      },
    });

    this.logger.log(`[NotebookFolder] 更新分类 → ${updated.name} (${updated.id})`);
    return this.toItem(updated);
  }

  async remove(id: string): Promise<void> {
    const existing = await this.prisma.notebookFolder.findUnique({
      where: { id },
      include: {
        _count: { select: { notebooks: true, children: true } },
      },
    });
    if (!existing) {
      throw new NotFoundException('分类不存在');
    }
    if (existing._count.children > 0) {
      throw new BadRequestException('请先删除子分类');
    }
    if (existing._count.notebooks > 0) {
      throw new BadRequestException('分类内仍有笔记，请先移出或删除笔记');
    }

    await this.prisma.notebookFolder.delete({ where: { id } });
    this.logger.log(`[NotebookFolder] 删除分类 → ${existing.name} (${id})`);
  }

  private toItem(row: {
    id: string;
    name: string;
    color: string;
    parentId: string | null;
    sort: number;
    createdAt: Date;
    updatedAt: Date;
    _count: { notebooks: number };
  }): NotebookFolderItem {
    return {
      id: row.id,
      name: row.name,
      color: resolveFolderColor(row.color),
      parentId: row.parentId,
      sort: row.sort,
      notebookCount: row._count.notebooks,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  private async ensureExists(id: string): Promise<void> {
    const existing = await this.prisma.notebookFolder.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('分类不存在');
    }
  }
}
