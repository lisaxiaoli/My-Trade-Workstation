import { Prisma } from '@prisma/client';
import {
  extractNotebookLinkTargets,
  extractPendingLinkTitles,
  resolveNotebookLinkNodes,
  updateNotebookLinkTitlesInDoc,
} from '../../common/utils/tiptap-notebook-links';
import {
  extractPlainTextFromTiptap,
  normalizeTiptapContent,
} from '../../common/utils/tiptap-plain-text';
import { extractNotebookHeadings } from './notebook-heading.util';

/**
 * 根据正文 notebookLink 节点重建某笔记的出站边（跳过自链与无效 id）
 */
export async function rebuildNotebookOutboundLinks(
  tx: Prisma.TransactionClient,
  fromId: string,
  content: Record<string, unknown>,
): Promise<void> {
  const targets = extractNotebookLinkTargets(content)
    .map((item) => item.notebookId)
    .filter((notebookId) => notebookId !== fromId);
  const uniqueIds = [...new Set(targets)];

  await tx.notebookLink.deleteMany({ where: { fromId } });
  if (uniqueIds.length === 0) {
    return;
  }

  const existing = await tx.notebook.findMany({
    where: { id: { in: uniqueIds } },
    select: { id: true },
  });
  const validIds = existing.map((row) => row.id);
  if (validIds.length === 0) {
    return;
  }

  await tx.notebookLink.createMany({
    data: validIds.map((toId) => ({ fromId, toId })),
  });
}

/**
 * 目标笔记改名后，同步所有引用方正文中的 notebookLink.title
 */
export async function syncInboundNotebookLinkTitles(
  tx: Prisma.TransactionClient,
  toId: string,
  newTitle: string,
): Promise<number> {
  const links = await tx.notebookLink.findMany({
    where: { toId },
    select: { fromId: true },
  });
  if (links.length === 0) {
    return 0;
  }

  let updatedCount = 0;
  for (const { fromId } of links) {
    const note = await tx.notebook.findUnique({
      where: { id: fromId },
      select: { content: true },
    });
    if (!note) {
      continue;
    }

    let content: Record<string, unknown>;
    try {
      content = normalizeTiptapContent(note.content);
    } catch {
      continue;
    }

    const { content: next, changed } = updateNotebookLinkTitlesInDoc(
      content,
      toId,
      newTitle,
    );
    if (!changed) {
      continue;
    }

    await tx.notebook.update({
      where: { id: fromId },
      data: {
        content: next as Prisma.InputJsonValue,
        plainText: extractPlainTextFromTiptap(next),
      },
    });
    updatedCount += 1;
  }

  return updatedCount;
}

/**
 * 用当前库中存活笔记校正 content 内链接标题 / pending 绑定 / 死链标记（仅内存）
 */
export async function resolveNotebookContentLinks(
  tx: Prisma.TransactionClient | PrismaServiceLike,
  content: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  const targets = extractNotebookLinkTargets(content);
  const pendingTitles = extractPendingLinkTitles(content);
  if (targets.length === 0 && pendingTitles.length === 0) {
    return content;
  }

  const ids = targets.map((item) => item.notebookId);
  const liveById =
    ids.length > 0
      ? await tx.notebook.findMany({
          where: { id: { in: ids } },
          select: { id: true, title: true, content: true },
        })
      : [];
  const liveByTitle =
    pendingTitles.length > 0
      ? await tx.notebook.findMany({
          where: { title: { in: pendingTitles } },
          select: { id: true, title: true },
        })
      : [];

  const liveTitles = new Map<string, string>();
  for (const row of liveById) {
    liveTitles.set(row.id, row.title);
  }
  for (const row of liveByTitle) {
    liveTitles.set(row.id, row.title);
  }

  const titleToId = new Map<string, string>();
  const headingTitlesByNotebookId = new Map<string, Map<string, string>>();
  for (const row of [...liveById, ...liveByTitle]) {
    titleToId.set(row.title.trim().toLowerCase(), row.id);
  }
  for (const row of liveById) {
    headingTitlesByNotebookId.set(
      row.id,
      new Map(
        extractNotebookHeadings(row.content).map((heading) => [heading.id, heading.title]),
      ),
    );
  }

  const { content: resolved } = resolveNotebookLinkNodes(
    content,
    liveTitles,
    headingTitlesByNotebookId,
    titleToId,
  );
  return resolved;
}

/** 兼容 PrismaService / TransactionClient 的最小接口 */
interface PrismaServiceLike {
  notebook: {
    findMany: Prisma.TransactionClient['notebook']['findMany'];
  };
}
