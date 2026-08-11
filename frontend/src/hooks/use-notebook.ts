import { useCallback, useEffect, useRef, useState } from 'react';
import { message, Modal } from 'antd';
import { useNotebookList } from '@/hooks/use-notebook-list';
import {
  EMPTY_TIPTAP_DOC,
  sortNotebookListItems,
  toNotebookDraft,
  toNotebookListItem,
  type NotebookDraft,
  type NotebookFolderFilter,
} from '@/lib/notebook';
import {
  NOTEBOOK_AUTOSAVE_DELAY_MS,
  NOTEBOOK_FORCE_SAVE_MS,
  buildNotebookUpdatePayload,
  flushNotebookSaveOnUnload,
  isNotebookDraftContentEqual,
} from '@/lib/notebook-save';
import { notebookApi } from '@/services/notebook';
import type { NotebookFolder, NotebookListItem, Tag } from '@/types/api';

export type { NotebookDraft };

interface UseNotebookResult {
  tags: Tag[];
  folders: NotebookFolder[];
  items: NotebookListItem[];
  total: number;
  listLoading: boolean;
  loadingMore: boolean;
  hasMore: boolean;
  detailLoading: boolean;
  saving: boolean;
  saveError: string | null;
  lastSavedAt: string | null;
  keyword: string;
  setKeyword: (value: string) => void;
  filterTagId: string | 'all';
  setFilterTagId: (value: string | 'all') => void;
  filterFolderId: NotebookFolderFilter;
  setFilterFolderId: (value: NotebookFolderFilter) => void;
  selectedId: string | null;
  draft: NotebookDraft | null;
  dirty: boolean;
  editorRevision: number;
  selectNotebook: (id: string) => Promise<void>;
  createNotebook: () => Promise<void>;
  deleteCurrent: () => Promise<void>;
  patchDraft: (
    patch: Partial<
      Pick<NotebookDraft, 'title' | 'content' | 'tagIds' | 'folderId' | 'isPinned'>
    >,
  ) => void;
  saveNow: () => Promise<boolean>;
  createTag: (name: string, color: string) => Promise<Tag | null>;
  renameTag: (id: string, name: string, color: string) => Promise<boolean>;
  deleteTag: (id: string) => Promise<boolean>;
  createFolder: (name: string, color: string) => Promise<NotebookFolder | null>;
  renameFolder: (id: string, name: string, color: string) => Promise<boolean>;
  deleteFolder: (id: string) => Promise<boolean>;
  refreshList: () => Promise<void>;
  loadMore: () => Promise<void>;
}

export function useNotebook(): UseNotebookResult {
  const list = useNotebookList();
  const [detailLoading, setDetailLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<NotebookDraft | null>(null);
  const [dirty, setDirty] = useState(false);
  const [editorRevision, setEditorRevision] = useState(0);

  const draftRef = useRef<NotebookDraft | null>(null);
  const baselineRef = useRef<NotebookDraft | null>(null);
  const selectedIdRef = useRef<string | null>(null);
  const dirtyRef = useRef(false);
  const autosaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const forceSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savingRef = useRef(false);

  useEffect(() => {
    draftRef.current = draft;
  }, [draft]);

  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);

  useEffect(() => {
    dirtyRef.current = dirty;
  }, [dirty]);

  const clearAutosaveTimer = useCallback((): void => {
    if (autosaveTimerRef.current) {
      clearTimeout(autosaveTimerRef.current);
      autosaveTimerRef.current = null;
    }
  }, []);

  const clearForceSaveTimer = useCallback((): void => {
    if (forceSaveTimerRef.current) {
      clearTimeout(forceSaveTimerRef.current);
      forceSaveTimerRef.current = null;
    }
  }, []);

  const clearSaveTimers = useCallback((): void => {
    clearAutosaveTimer();
    clearForceSaveTimer();
  }, [clearAutosaveTimer, clearForceSaveTimer]);

  const markClean = useCallback(
    (nextDraft: NotebookDraft): void => {
      baselineRef.current = nextDraft;
      draftRef.current = nextDraft;
      setDraft(nextDraft);
      dirtyRef.current = false;
      setDirty(false);
      setLastSavedAt(nextDraft.updatedAt);
      clearForceSaveTimer();
    },
    [clearForceSaveTimer],
  );

  const persistDraft = useCallback(async (): Promise<boolean> => {
    const id = selectedIdRef.current;
    const current = draftRef.current;
    const baseline = baselineRef.current;
    if (!id || !current || !baseline || !dirtyRef.current || savingRef.current) {
      return true;
    }

    const payload = buildNotebookUpdatePayload(current, baseline);
    if (!payload) {
      dirtyRef.current = false;
      setDirty(false);
      clearForceSaveTimer();
      return true;
    }

    savingRef.current = true;
    setSaving(true);
    setSaveError(null);

    try {
      const updated = await notebookApi.update(id, payload);
      if (selectedIdRef.current !== id) {
        return true;
      }
      const nextDraft = toNotebookDraft(updated);
      markClean(nextDraft);
      list.setItems((prev) =>
        sortNotebookListItems(
          prev.map((item) => (item.id === updated.id ? toNotebookListItem(updated) : item)),
        ),
      );
      void list.refreshFolders();
      return true;
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : '保存失败';
      setSaveError(msg);
      if (msg.includes('刷新')) {
        message.warning(msg);
        try {
          const latest = await notebookApi.get(id);
          if (selectedIdRef.current === id) {
            const nextDraft = toNotebookDraft(latest);
            markClean(nextDraft);
            setEditorRevision((value) => value + 1);
          }
        } catch {
          // ignore reload failure
        }
      } else {
        message.error(msg);
      }
      return false;
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }, [clearForceSaveTimer, list.refreshFolders, list.setItems, markClean]);

  const scheduleAutosave = useCallback((): void => {
    clearAutosaveTimer();
    autosaveTimerRef.current = setTimeout(() => {
      autosaveTimerRef.current = null;
      void persistDraft();
    }, NOTEBOOK_AUTOSAVE_DELAY_MS);
  }, [clearAutosaveTimer, persistDraft]);

  const ensureForceSaveTimer = useCallback((): void => {
    if (forceSaveTimerRef.current) {
      return;
    }
    forceSaveTimerRef.current = setTimeout(() => {
      forceSaveTimerRef.current = null;
      clearAutosaveTimer();
      void persistDraft();
    }, NOTEBOOK_FORCE_SAVE_MS);
  }, [clearAutosaveTimer, persistDraft]);

  const patchDraft = useCallback(
    (
      patch: Partial<
        Pick<NotebookDraft, 'title' | 'content' | 'tagIds' | 'folderId' | 'isPinned'>
      >,
    ): void => {
      const prev = draftRef.current;
      if (!prev) {
        return;
      }

      const next: NotebookDraft = { ...prev, ...patch };
      draftRef.current = next;
      setDraft(next);

      const baseline = baselineRef.current;
      if (baseline && isNotebookDraftContentEqual(next, baseline)) {
        dirtyRef.current = false;
        setDirty(false);
        clearSaveTimers();
        return;
      }

      dirtyRef.current = true;
      setDirty(true);
      scheduleAutosave();
      ensureForceSaveTimer();
    },
    [clearSaveTimers, ensureForceSaveTimer, scheduleAutosave],
  );

  const selectNotebook = useCallback(
    async (id: string): Promise<void> => {
      if (id === selectedIdRef.current) {
        return;
      }

      clearSaveTimers();
      if (dirtyRef.current) {
        await persistDraft();
      }

      setDetailLoading(true);
      try {
        const detail = await notebookApi.get(id);
        const nextDraft = toNotebookDraft(detail);
        selectedIdRef.current = detail.id;
        setSelectedId(detail.id);
        markClean(nextDraft);
        setSaveError(null);
        setEditorRevision((value) => value + 1);
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : '加载笔记失败';
        message.error(msg);
      } finally {
        setDetailLoading(false);
      }
    },
    [clearSaveTimers, markClean, persistDraft],
  );

  const createNotebook = useCallback(async (): Promise<void> => {
    clearSaveTimers();
    if (dirtyRef.current) {
      await persistDraft();
    }

    try {
      const folderId =
        list.filterFolderId === 'all' || list.filterFolderId === 'uncategorized'
          ? null
          : list.filterFolderId;
      const created = await notebookApi.create({
        title: '无标题笔记',
        content: { ...EMPTY_TIPTAP_DOC },
        tagIds: list.filterTagId === 'all' ? [] : [list.filterTagId],
        folderId,
      });
      const nextDraft = toNotebookDraft(created);
      selectedIdRef.current = created.id;
      setSelectedId(created.id);
      markClean(nextDraft);
      setSaveError(null);
      setEditorRevision((value) => value + 1);
      await Promise.all([list.refreshList(), list.refreshFolders()]);
      message.success('已新建笔记');
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : '新建失败';
      message.error(msg);
    }
  }, [
    clearSaveTimers,
    list.filterFolderId,
    list.filterTagId,
    list.refreshFolders,
    list.refreshList,
    markClean,
    persistDraft,
  ]);

  const deleteCurrent = useCallback(async (): Promise<void> => {
    const id = selectedIdRef.current;
    if (!id) {
      return;
    }

    Modal.confirm({
      title: '删除笔记',
      content: '删除后不可恢复，确认删除当前笔记？',
      okText: '删除',
      okType: 'danger',
      cancelText: '取消',
      onOk: async () => {
        clearSaveTimers();
        try {
          await notebookApi.remove(id);
          draftRef.current = null;
          baselineRef.current = null;
          selectedIdRef.current = null;
          dirtyRef.current = false;
          setSelectedId(null);
          setDraft(null);
          setDirty(false);
          setSaveError(null);
          setLastSavedAt(null);
          await Promise.all([list.refreshList(), list.refreshFolders()]);
          message.success('已删除');
        } catch (error: unknown) {
          const msg = error instanceof Error ? error.message : '删除失败';
          message.error(msg);
          throw error;
        }
      },
    });
  }, [clearSaveTimers, list.refreshFolders, list.refreshList]);

  const saveNow = useCallback(async (): Promise<boolean> => {
    clearSaveTimers();
    return persistDraft();
  }, [clearSaveTimers, persistDraft]);

  useEffect(() => {
    const onVisibilityChange = (): void => {
      if (document.visibilityState === 'hidden' && dirtyRef.current) {
        clearAutosaveTimer();
        void persistDraft();
      }
    };

    const onBeforeUnload = (): void => {
      if (!dirtyRef.current) {
        return;
      }
      const id = selectedIdRef.current;
      const current = draftRef.current;
      const baseline = baselineRef.current;
      if (!id || !current || !baseline) {
        return;
      }
      const payload = buildNotebookUpdatePayload(current, baseline);
      if (!payload) {
        return;
      }
      flushNotebookSaveOnUnload(id, payload);
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('beforeunload', onBeforeUnload);
      clearSaveTimers();
    };
  }, [clearAutosaveTimer, clearSaveTimers, persistDraft]);

  return {
    tags: list.tags,
    folders: list.folders,
    items: list.items,
    total: list.total,
    listLoading: list.listLoading,
    loadingMore: list.loadingMore,
    hasMore: list.hasMore,
    detailLoading,
    saving,
    saveError,
    lastSavedAt,
    keyword: list.keyword,
    setKeyword: list.setKeyword,
    filterTagId: list.filterTagId,
    setFilterTagId: list.setFilterTagId,
    filterFolderId: list.filterFolderId,
    setFilterFolderId: list.setFilterFolderId,
    selectedId,
    draft,
    dirty,
    editorRevision,
    selectNotebook,
    createNotebook,
    deleteCurrent,
    patchDraft,
    saveNow,
    createTag: list.createTag,
    renameTag: list.renameTag,
    deleteTag: list.deleteTag,
    createFolder: list.createFolder,
    renameFolder: list.renameFolder,
    deleteFolder: list.deleteFolder,
    refreshList: list.refreshList,
    loadMore: list.loadMore,
  };
}
