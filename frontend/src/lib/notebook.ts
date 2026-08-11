import type {
  NotebookDetail,
  NotebookListItem,
  TiptapDoc,
} from '@/types/api';

export const EMPTY_TIPTAP_DOC = {
  type: 'doc',
  content: [{ type: 'paragraph' }],
} as const;

export const NOTEBOOK_TAG_TYPE = 'notebook';

/** 列表筛选：未分类 */
export const UNCATEGORIZED_FOLDER_ID = 'uncategorized';

export type NotebookFolderFilter = 'all' | typeof UNCATEGORIZED_FOLDER_ID | string;

export interface NotebookDraft {
  title: string;
  content: TiptapDoc;
  tagIds: string[];
  folderId: string | null;
  isPinned: boolean;
  updatedAt: string;
}

export function toNotebookDraft(detail: NotebookDetail): NotebookDraft {
  return {
    title: detail.title,
    content: detail.content,
    tagIds: detail.tags.map((tag) => tag.id),
    folderId: detail.folderId,
    isPinned: detail.isPinned,
    updatedAt: detail.updatedAt,
  };
}

export function toNotebookListItem(detail: NotebookDetail): NotebookListItem {
  return {
    id: detail.id,
    title: detail.title,
    plainText: detail.plainText.slice(0, 200),
    isPinned: detail.isPinned,
    folderId: detail.folderId,
    folder: detail.folder,
    createdAt: detail.createdAt,
    updatedAt: detail.updatedAt,
    tags: detail.tags,
  };
}

export function sortNotebookListItems(items: NotebookListItem[]): NotebookListItem[] {
  return [...items].sort((a, b) => {
    if (a.isPinned !== b.isPinned) {
      return a.isPinned ? -1 : 1;
    }
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });
}
