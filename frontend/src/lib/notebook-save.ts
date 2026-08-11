import type { NotebookDraft } from '@/lib/notebook';
import type { UpdateNotebookDto } from '@/types/api';

/** 停止编辑后防抖保存 */
export const NOTEBOOK_AUTOSAVE_DELAY_MS = 2000;

/** 连续编辑强制保存间隔 */
export const NOTEBOOK_FORCE_SAVE_MS = 30000;

function sameTagIds(a: string[], b: string[]): boolean {
  if (a.length !== b.length) {
    return false;
  }
  return a.every((id, index) => id === b[index]);
}

/** 比较可编辑字段（忽略 updatedAt）是否一致 */
export function isNotebookDraftContentEqual(
  a: NotebookDraft,
  b: NotebookDraft,
): boolean {
  const titleA = a.title.trim() || '无标题笔记';
  const titleB = b.title.trim() || '无标题笔记';
  return (
    titleA === titleB &&
    a.isPinned === b.isPinned &&
    a.folderId === b.folderId &&
    sameTagIds(a.tagIds, b.tagIds) &&
    JSON.stringify(a.content) === JSON.stringify(b.content)
  );
}

/**
 * 相对基线只组装变化字段；无变化返回 null（跳过请求）
 */
export function buildNotebookUpdatePayload(
  current: NotebookDraft,
  baseline: NotebookDraft,
): UpdateNotebookDto | null {
  const payload: UpdateNotebookDto = {
    expectedUpdatedAt: current.updatedAt,
  };
  let changed = false;

  const title = current.title.trim() || '无标题笔记';
  const baselineTitle = baseline.title.trim() || '无标题笔记';
  if (title !== baselineTitle) {
    payload.title = title;
    changed = true;
  }

  if (JSON.stringify(current.content) !== JSON.stringify(baseline.content)) {
    payload.content = current.content;
    changed = true;
  }

  if (!sameTagIds(current.tagIds, baseline.tagIds)) {
    payload.tagIds = current.tagIds;
    changed = true;
  }

  if (current.folderId !== baseline.folderId) {
    payload.folderId = current.folderId;
    changed = true;
  }

  if (current.isPinned !== baseline.isPinned) {
    payload.isPinned = current.isPinned;
    changed = true;
  }

  return changed ? payload : null;
}

/**
 * 页面关闭时的尽力保存。
 * sendBeacon 只能 POST，当前接口为 PUT，故用 fetch + keepalive。
 */
export function flushNotebookSaveOnUnload(
  id: string,
  payload: UpdateNotebookDto,
): void {
  const body = JSON.stringify(payload);
  try {
    void fetch(`/api/notebooks/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
      credentials: 'same-origin',
    });
  } catch {
    // 卸载阶段无法可靠处理错误
  }
}
