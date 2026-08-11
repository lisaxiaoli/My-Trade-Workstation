import { Prisma } from '@prisma/client';
import { resolveFolderColor, resolveTagColor } from '../../common/constants/morandi-tag-colors';
import {
  extractPlainTextFromTiptap,
  normalizeTiptapContent,
} from '../../common/utils/tiptap-plain-text';
import { resolveNotebookContentLinks } from './notebook-link.util';
import type { NotebookDetail, NotebookListItem } from './notebook.types';

const PLAIN_TEXT_PREVIEW_LENGTH = 200;

export const notebookInclude = {
  folder: true,
  tags: {
    include: {
      tag: true,
    },
  },
} satisfies Prisma.NotebookInclude;

export type NotebookWithRelations = Prisma.NotebookGetPayload<{
  include: typeof notebookInclude;
}>;

export function toNotebookListItem(row: NotebookWithRelations): NotebookListItem {
  return {
    id: row.id,
    title: row.title,
    plainText: truncatePlainText(row.plainText, PLAIN_TEXT_PREVIEW_LENGTH),
    isPinned: row.isPinned,
    folderId: row.folderId,
    folder: row.folder
      ? {
          id: row.folder.id,
          name: row.folder.name,
          color: resolveFolderColor(row.folder.color),
        }
      : null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    tags: row.tags
      .map((item) => ({
        id: item.tag.id,
        name: item.tag.name,
        type: item.tag.type,
        color: resolveTagColor(item.tag.color),
        sort: item.tag.sort,
      }))
      .sort((a, b) => a.sort - b.sort || a.name.localeCompare(b.name, 'zh-CN')),
  };
}

export function toNotebookContentObject(
  content: Prisma.JsonValue,
): Record<string, unknown> {
  if (content && typeof content === 'object' && !Array.isArray(content)) {
    return content as Record<string, unknown>;
  }
  return normalizeTiptapContent(null);
}

export async function toResolvedNotebookDetail(
  prisma: {
    notebook: {
      findMany: Prisma.TransactionClient['notebook']['findMany'];
    };
  },
  row: NotebookWithRelations,
): Promise<NotebookDetail> {
  const content = await resolveNotebookContentLinks(
    prisma,
    toNotebookContentObject(row.content),
  );
  return {
    ...toNotebookListItem(row),
    content,
    plainText: extractPlainTextFromTiptap(content),
  };
}

function truncatePlainText(plainText: string, maxLength: number): string {
  if (plainText.length <= maxLength) {
    return plainText;
  }
  return `${plainText.slice(0, maxLength)}…`;
}
