import { BadRequestException } from '@nestjs/common';
import { NOTEBOOK_MAX_TAGS } from '../../common/constants/morandi-tag-colors';
import { PrismaService } from '../../prisma/prisma.service';

const NOTEBOOK_TAG_TYPE = 'notebook';

export function normalizeNotebookTagIds(tagIds: string[] | undefined): string[] {
  if (!tagIds || tagIds.length === 0) {
    return [];
  }
  const unique = [...new Set(tagIds.map((id) => id.trim()).filter(Boolean))];
  if (unique.length > NOTEBOOK_MAX_TAGS) {
    throw new BadRequestException(`每篇笔记最多挂 ${NOTEBOOK_MAX_TAGS} 个标签`);
  }
  return unique;
}

export async function resolveNotebookFolderId(
  prisma: PrismaService,
  folderId: string | null | undefined,
): Promise<string | null> {
  if (folderId === undefined || folderId === null || folderId === '') {
    return null;
  }
  const folder = await prisma.notebookFolder.findUnique({
    where: { id: folderId },
    select: { id: true },
  });
  if (!folder) {
    throw new BadRequestException('分类不存在');
  }
  return folder.id;
}

export async function assertNotebookTags(
  prisma: PrismaService,
  tagIds: string[],
): Promise<void> {
  if (tagIds.length === 0) {
    return;
  }
  const tags = await prisma.tag.findMany({
    where: { id: { in: tagIds }, type: NOTEBOOK_TAG_TYPE },
    select: { id: true },
  });
  if (tags.length !== tagIds.length) {
    throw new BadRequestException('存在无效的笔记本标签');
  }
}
