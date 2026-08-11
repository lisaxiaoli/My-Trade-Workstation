import { useCallback, useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import { message } from 'antd';
import {
  NOTEBOOK_TAG_TYPE,
  type NotebookFolderFilter,
} from '@/lib/notebook';
import { resolveTagColor } from '@/lib/morandi-tag-colors';
import { notebookApi } from '@/services/notebook';
import { notebookFolderApi } from '@/services/notebook-folder';
import { tagApi } from '@/services/tag';
import type { NotebookFolder, NotebookListItem, Tag } from '@/types/api';

const LIST_PAGE_SIZE = 20;

interface UseNotebookListResult {
  tags: Tag[];
  folders: NotebookFolder[];
  setFolders: Dispatch<SetStateAction<NotebookFolder[]>>;
  items: NotebookListItem[];
  setItems: Dispatch<SetStateAction<NotebookListItem[]>>;
  total: number;
  listLoading: boolean;
  loadingMore: boolean;
  hasMore: boolean;
  keyword: string;
  setKeyword: (value: string) => void;
  filterTagId: string | 'all';
  setFilterTagId: (value: string | 'all') => void;
  filterFolderId: NotebookFolderFilter;
  setFilterFolderId: (value: NotebookFolderFilter) => void;
  refreshList: () => Promise<void>;
  loadMore: () => Promise<void>;
  refreshFolders: () => Promise<void>;
  createTag: (name: string, color: string) => Promise<Tag | null>;
  renameTag: (id: string, name: string, color: string) => Promise<boolean>;
  deleteTag: (id: string) => Promise<boolean>;
  createFolder: (name: string, color: string) => Promise<NotebookFolder | null>;
  renameFolder: (id: string, name: string, color: string) => Promise<boolean>;
  deleteFolder: (id: string) => Promise<boolean>;
}

export function useNotebookList(): UseNotebookListResult {
  const [tags, setTags] = useState<Tag[]>([]);
  const [folders, setFolders] = useState<NotebookFolder[]>([]);
  const [items, setItems] = useState<NotebookListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [listLoading, setListLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [debouncedKeyword, setDebouncedKeyword] = useState('');
  const [filterTagId, setFilterTagId] = useState<string | 'all'>('all');
  const [filterFolderId, setFilterFolderId] = useState<NotebookFolderFilter>('all');

  const hasMore = items.length < total;

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedKeyword(keyword.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [keyword]);

  const refreshFolders = useCallback(async (): Promise<void> => {
    const data = await notebookFolderApi.list();
    setFolders(data);
  }, []);

  const fetchPage = useCallback(
    async (nextPage: number, mode: 'replace' | 'append'): Promise<void> => {
      if (mode === 'replace') {
        setListLoading(true);
      } else {
        setLoadingMore(true);
      }

      try {
        const result = await notebookApi.list({
          page: nextPage,
          pageSize: LIST_PAGE_SIZE,
          keyword: debouncedKeyword || undefined,
          tagId: filterTagId === 'all' ? undefined : filterTagId,
          folderId: filterFolderId === 'all' ? undefined : filterFolderId,
        });
        setTotal(result.total);
        setPage(result.page);
        setItems((prev) => {
          if (mode === 'replace') {
            return result.items;
          }
          const seen = new Set(prev.map((item) => item.id));
          const appended = result.items.filter((item) => !seen.has(item.id));
          return [...prev, ...appended];
        });
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : '加载笔记列表失败';
        message.error(msg);
      } finally {
        if (mode === 'replace') {
          setListLoading(false);
        } else {
          setLoadingMore(false);
        }
      }
    },
    [debouncedKeyword, filterTagId, filterFolderId],
  );

  const refreshList = useCallback(async (): Promise<void> => {
    await fetchPage(1, 'replace');
  }, [fetchPage]);

  const loadMore = useCallback(async (): Promise<void> => {
    if (listLoading || loadingMore || items.length >= total) {
      return;
    }
    await fetchPage(page + 1, 'append');
  }, [fetchPage, items.length, listLoading, loadingMore, page, total]);

  useEffect(() => {
    void tagApi.list(NOTEBOOK_TAG_TYPE).then(setTags).catch((error: unknown) => {
      const msg = error instanceof Error ? error.message : '加载标签失败';
      message.error(msg);
    });
  }, []);

  useEffect(() => {
    void refreshFolders().catch((error: unknown) => {
      const msg = error instanceof Error ? error.message : '加载分类失败';
      message.error(msg);
    });
  }, [refreshFolders]);

  useEffect(() => {
    void refreshList();
  }, [refreshList]);

  const createTag = useCallback(
    async (name: string, color: string): Promise<Tag | null> => {
      const trimmed = name.trim();
      if (!trimmed) {
        return null;
      }
      try {
        const created = await tagApi.create({
          name: trimmed,
          type: NOTEBOOK_TAG_TYPE,
          color: resolveTagColor(color),
          sort: tags.length,
        });
        setTags((prev) => [...prev, created]);
        message.success('标签已创建');
        return created;
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : '创建标签失败';
        message.error(msg);
        return null;
      }
    },
    [tags.length],
  );

  const renameTag = useCallback(
    async (id: string, name: string, color: string): Promise<boolean> => {
      const trimmed = name.trim();
      if (!trimmed) {
        return false;
      }
      try {
        const updated = await tagApi.update(id, {
          name: trimmed,
          color: resolveTagColor(color),
        });
        setTags((prev) => prev.map((item) => (item.id === id ? updated : item)));
        setItems((prev) =>
          prev.map((item) => ({
            ...item,
            tags: item.tags.map((tag) =>
              tag.id === id
                ? { ...tag, name: updated.name, color: updated.color }
                : tag,
            ),
          })),
        );
        message.success('标签已更新');
        return true;
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : '更新标签失败';
        message.error(msg);
        return false;
      }
    },
    [],
  );

  const deleteTag = useCallback(
    async (id: string): Promise<boolean> => {
      try {
        await tagApi.remove(id);
        setTags((prev) => prev.filter((item) => item.id !== id));
        setItems((prev) =>
          prev.map((item) => ({
            ...item,
            tags: item.tags.filter((tag) => tag.id !== id),
          })),
        );
        if (filterTagId === id) {
          setFilterTagId('all');
        }
        message.success('标签已删除');
        return true;
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : '删除标签失败';
        message.error(msg);
        return false;
      }
    },
    [filterTagId],
  );

  const createFolder = useCallback(async (name: string, color: string): Promise<NotebookFolder | null> => {
    const trimmed = name.trim();
    if (!trimmed) {
      return null;
    }
    try {
      const created = await notebookFolderApi.create({
        name: trimmed,
        color,
        sort: folders.length,
      });
      setFolders((prev) => [...prev, created]);
      message.success('分类已创建');
      return created;
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : '创建分类失败';
      message.error(msg);
      return null;
    }
  }, [folders.length]);

  const renameFolder = useCallback(async (id: string, name: string, color: string): Promise<boolean> => {
    const trimmed = name.trim();
    if (!trimmed) {
      return false;
    }
    try {
      const updated = await notebookFolderApi.update(id, { name: trimmed, color });
      setFolders((prev) => prev.map((item) => (item.id === id ? updated : item)));
      setItems((prev) =>
        prev.map((item) =>
          item.folderId === id && item.folder
            ? {
                ...item,
                folder: {
                  ...item.folder,
                  name: updated.name,
                  color: updated.color,
                },
              }
            : item,
        ),
      );
      message.success('分类已更新');
      return true;
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : '更新分类失败';
      message.error(msg);
      return false;
    }
  }, []);

  const deleteFolder = useCallback(
    async (id: string): Promise<boolean> => {
      try {
        await notebookFolderApi.remove(id);
        setFolders((prev) => prev.filter((item) => item.id !== id));
        if (filterFolderId === id) {
          setFilterFolderId('all');
        }
        message.success('分类已删除');
        return true;
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : '删除分类失败';
        message.error(msg);
        return false;
      }
    },
    [filterFolderId],
  );

  return {
    tags,
    folders,
    setFolders,
    items,
    setItems,
    total,
    listLoading,
    loadingMore,
    hasMore,
    keyword,
    setKeyword,
    filterTagId,
    setFilterTagId,
    filterFolderId,
    setFilterFolderId,
    refreshList,
    loadMore,
    refreshFolders,
    createTag,
    renameTag,
    deleteTag,
    createFolder,
    renameFolder,
    deleteFolder,
  };
}
