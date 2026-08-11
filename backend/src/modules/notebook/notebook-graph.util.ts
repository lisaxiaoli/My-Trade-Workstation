import { PrismaService } from '../../prisma/prisma.service';
import { resolveFolderColor } from '../../common/constants/morandi-tag-colors';
import type { NotebookGraphResult } from './notebook.types';

const GRAPH_SNIPPET_MAX = 120;

export async function loadNotebookGraph(
  prisma: PrismaService,
): Promise<NotebookGraphResult> {
  const [rows, edges] = await prisma.$transaction([
    prisma.notebook.findMany({
      select: {
        id: true,
        title: true,
        isPinned: true,
        plainText: true,
        folderId: true,
        folder: { select: { id: true, name: true, color: true } },
      },
      orderBy: [{ isPinned: 'desc' }, { updatedAt: 'desc' }],
    }),
    prisma.notebookLink.findMany({
      select: { fromId: true, toId: true },
    }),
  ]);

  const nodes = rows.map((row) => ({
    id: row.id,
    title: row.title,
    isPinned: row.isPinned,
    folderId: row.folderId,
    folderName: row.folder?.name ?? null,
    folderColor: row.folder ? resolveFolderColor(row.folder.color) : null,
    snippet: truncateSnippet(row.plainText),
  }));

  return { nodes, edges };
}

function truncateSnippet(plainText: string): string {
  const text = plainText.replace(/\s+/g, ' ').trim();
  if (text.length <= GRAPH_SNIPPET_MAX) {
    return text;
  }
  return `${text.slice(0, GRAPH_SNIPPET_MAX)}…`;
}
