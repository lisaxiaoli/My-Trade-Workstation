import { useCallback, useEffect, useMemo, useState } from 'react';
import { message } from 'antd';
import { checklistApi } from '@/services/checklist';
import { tagApi } from '@/services/tag';
import type { Checklist, CreateChecklistDto, Tag, UpdateChecklistModuleDto } from '@/types/api';

export interface ChecklistGroup {
  key: string;
  moduleName: string;
  tagId: string;
  tag: Tag;
  items: Checklist[];
}

interface UseChecklistResult {
  tags: Tag[];
  groups: ChecklistGroup[];
  loading: boolean;
  activeTagId: string | 'all';
  setActiveTagId: (tagId: string | 'all') => void;
  createOpen: boolean;
  setCreateOpen: (open: boolean) => void;
  editGroup: ChecklistGroup | null;
  setEditGroup: (group: ChecklistGroup | null) => void;
  creating: boolean;
  updating: boolean;
  deleting: boolean;
  refresh: () => Promise<void>;
  createChecklist: (dto: CreateChecklistDto) => Promise<boolean>;
  updateChecklistModule: (dto: UpdateChecklistModuleDto) => Promise<boolean>;
  deleteModule: (moduleName: string, tagId: string) => Promise<boolean>;
  deleteField: (id: string) => Promise<boolean>;
  deleteCheckPoint: (id: string, index: number) => Promise<boolean>;
  toggleCheckPointImportant: (id: string, index: number) => Promise<boolean>;
}

export function useChecklist(): UseChecklistResult {
  const [tags, setTags] = useState<Tag[]>([]);
  const [list, setList] = useState<Checklist[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeTagId, setActiveTagId] = useState<string | 'all'>('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [editGroup, setEditGroup] = useState<ChecklistGroup | null>(null);
  const [creating, setCreating] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const fetchTags = useCallback(async (): Promise<void> => {
    const data = await tagApi.list('checklist');
    setTags(data);
  }, []);

  const fetchChecklists = useCallback(async (): Promise<void> => {
    setLoading(true);
    try {
      const data = await checklistApi.list(
        activeTagId === 'all' ? undefined : { tagId: activeTagId },
      );
      setList(data);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : '加载清单失败';
      message.error(msg);
    } finally {
      setLoading(false);
    }
  }, [activeTagId]);

  const refresh = useCallback(async (): Promise<void> => {
    try {
      await Promise.all([fetchTags(), fetchChecklists()]);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : '刷新失败';
      message.error(msg);
    }
  }, [fetchTags, fetchChecklists]);

  useEffect(() => {
    void fetchTags();
  }, [fetchTags]);

  useEffect(() => {
    void fetchChecklists();
  }, [fetchChecklists]);

  const groups = useMemo((): ChecklistGroup[] => {
    const map = new Map<string, ChecklistGroup>();
    for (const item of list) {
      const key = `${item.tagId}::${item.moduleName}`;
      const existing = map.get(key);
      if (existing) {
        existing.items.push(item);
      } else {
        map.set(key, {
          key,
          moduleName: item.moduleName,
          tagId: item.tagId,
          tag: item.tag,
          items: [item],
        });
      }
    }
    return Array.from(map.values());
  }, [list]);

  const createChecklist = useCallback(
    async (dto: CreateChecklistDto): Promise<boolean> => {
      setCreating(true);
      try {
        await checklistApi.create(dto);
        message.success('创建成功');
        setCreateOpen(false);
        await fetchChecklists();
        return true;
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : '创建失败';
        message.error(msg);
        return false;
      } finally {
        setCreating(false);
      }
    },
    [fetchChecklists],
  );

  const updateChecklistModule = useCallback(
    async (dto: UpdateChecklistModuleDto): Promise<boolean> => {
      setUpdating(true);
      try {
        await checklistApi.updateModule(dto);
        message.success('保存成功');
        setEditGroup(null);
        await fetchChecklists();
        return true;
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : '保存失败';
        message.error(msg);
        return false;
      } finally {
        setUpdating(false);
      }
    },
    [fetchChecklists],
  );

  const deleteModule = useCallback(
    async (moduleName: string, tagId: string): Promise<boolean> => {
      setDeleting(true);
      try {
        await checklistApi.removeModule({ moduleName, tagId });
        message.success('模块已删除');
        await fetchChecklists();
        return true;
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : '删除模块失败';
        message.error(msg);
        return false;
      } finally {
        setDeleting(false);
      }
    },
    [fetchChecklists],
  );

  const deleteField = useCallback(
    async (id: string): Promise<boolean> => {
      setDeleting(true);
      try {
        await checklistApi.remove(id);
        message.success('字段已删除');
        await fetchChecklists();
        return true;
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : '删除字段失败';
        message.error(msg);
        return false;
      } finally {
        setDeleting(false);
      }
    },
    [fetchChecklists],
  );

  const deleteCheckPoint = useCallback(
    async (id: string, index: number): Promise<boolean> => {
      setDeleting(true);
      try {
        const result = await checklistApi.removeCheckPoint(id, index);
        message.success(result ? '要点已删除' : '已删除最后一条要点，字段已移除');
        await fetchChecklists();
        return true;
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : '删除要点失败';
        message.error(msg);
        return false;
      } finally {
        setDeleting(false);
      }
    },
    [fetchChecklists],
  );

  const toggleCheckPointImportant = useCallback(
    async (id: string, index: number): Promise<boolean> => {
      try {
        await checklistApi.toggleCheckPointImportant(id, index);
        await fetchChecklists();
        return true;
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : '更新重要标记失败';
        message.error(msg);
        return false;
      }
    },
    [fetchChecklists],
  );

  return {
    tags,
    groups,
    loading,
    activeTagId,
    setActiveTagId,
    createOpen,
    setCreateOpen,
    editGroup,
    setEditGroup,
    creating,
    updating,
    deleting,
    refresh,
    createChecklist,
    updateChecklistModule,
    deleteModule,
    deleteField,
    deleteCheckPoint,
    toggleCheckPointImportant,
  };
}
