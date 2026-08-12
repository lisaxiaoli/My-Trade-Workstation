import { useCallback, useEffect, useState } from 'react';
import { message, Modal } from 'antd';
import { promptTemplateApi } from '@/services/prompt-template';
import { tagApi } from '@/services/tag';
import { DEFAULT_MORANDI_TAG_COLOR } from '@/lib/morandi-tag-colors';
import type {
  CreatePromptTemplateDto,
  PromptTemplate,
  Tag,
  UpdatePromptTemplateDto,
} from '@/types/api';

const TAG_TYPE = 'prompt-template';

export interface PromptCategoryInput {
  name: string;
  color: string;
}

interface UsePromptTemplateResult {
  tags: Tag[];
  list: PromptTemplate[];
  loading: boolean;
  activeTagId: string | 'all';
  setActiveTagId: (tagId: string | 'all') => void;
  createOpen: boolean;
  setCreateOpen: (open: boolean) => void;
  editing: PromptTemplate | null;
  setEditing: (item: PromptTemplate | null) => void;
  using: PromptTemplate | null;
  setUsing: (item: PromptTemplate | null) => void;
  creating: boolean;
  updating: boolean;
  deleting: boolean;
  tagSaving: boolean;
  refresh: () => Promise<void>;
  createCategory: (input: PromptCategoryInput) => Promise<Tag | null>;
  updateCategory: (id: string, input: PromptCategoryInput) => Promise<boolean>;
  deleteCategory: (id: string) => Promise<boolean>;
  createTemplate: (dto: CreatePromptTemplateDto) => Promise<boolean>;
  updateTemplate: (id: string, dto: UpdatePromptTemplateDto) => Promise<boolean>;
  deleteTemplate: (id: string) => Promise<boolean>;
}

export function usePromptTemplate(): UsePromptTemplateResult {
  const [tags, setTags] = useState<Tag[]>([]);
  const [list, setList] = useState<PromptTemplate[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeTagId, setActiveTagId] = useState<string | 'all'>('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<PromptTemplate | null>(null);
  const [using, setUsing] = useState<PromptTemplate | null>(null);
  const [creating, setCreating] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [tagSaving, setTagSaving] = useState(false);

  const fetchTags = useCallback(async (): Promise<void> => {
    const data = await tagApi.list(TAG_TYPE);
    setTags(data);
  }, []);

  const fetchList = useCallback(async (): Promise<void> => {
    setLoading(true);
    try {
      const data = await promptTemplateApi.list(
        activeTagId === 'all' ? undefined : { tagId: activeTagId },
      );
      setList(data);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : '加载模板失败';
      message.error(msg);
    } finally {
      setLoading(false);
    }
  }, [activeTagId]);

  const refresh = useCallback(async (): Promise<void> => {
    try {
      await Promise.all([fetchTags(), fetchList()]);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : '刷新失败';
      message.error(msg);
    }
  }, [fetchTags, fetchList]);

  useEffect(() => {
    void fetchTags();
  }, [fetchTags]);

  useEffect(() => {
    void fetchList();
  }, [fetchList]);

  const createCategory = useCallback(
    async (input: PromptCategoryInput): Promise<Tag | null> => {
      setTagSaving(true);
      try {
        const tag = await tagApi.create({
          name: input.name.trim(),
          type: TAG_TYPE,
          color: input.color || DEFAULT_MORANDI_TAG_COLOR,
          sort: tags.length + 1,
        });
        message.success('分类已创建');
        await fetchTags();
        return tag;
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : '创建分类失败';
        message.error(msg);
        return null;
      } finally {
        setTagSaving(false);
      }
    },
    [tags.length, fetchTags],
  );

  const updateCategory = useCallback(
    async (id: string, input: PromptCategoryInput): Promise<boolean> => {
      setTagSaving(true);
      try {
        await tagApi.update(id, {
          name: input.name.trim(),
          color: input.color || DEFAULT_MORANDI_TAG_COLOR,
        });
        message.success('分类已更新');
        await Promise.all([fetchTags(), fetchList()]);
        return true;
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : '更新分类失败';
        message.error(msg);
        return false;
      } finally {
        setTagSaving(false);
      }
    },
    [fetchTags, fetchList],
  );

  const deleteCategory = useCallback(
    async (id: string): Promise<boolean> => {
      return new Promise((resolve) => {
        Modal.confirm({
          title: '删除分类',
          content: '若该分类下仍有模板将无法删除。确定继续？',
          okText: '删除',
          okType: 'danger',
          cancelText: '取消',
          onOk: async () => {
            try {
              await tagApi.remove(id);
              message.success('分类已删除');
              if (activeTagId === id) {
                setActiveTagId('all');
              }
              await fetchTags();
              resolve(true);
            } catch (error: unknown) {
              const msg = error instanceof Error ? error.message : '删除分类失败';
              message.error(msg);
              resolve(false);
            }
          },
          onCancel: () => resolve(false),
        });
      });
    },
    [activeTagId, fetchTags],
  );

  const createTemplate = useCallback(
    async (dto: CreatePromptTemplateDto): Promise<boolean> => {
      setCreating(true);
      try {
        await promptTemplateApi.create(dto);
        message.success('创建成功');
        setCreateOpen(false);
        await fetchList();
        return true;
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : '创建失败';
        message.error(msg);
        return false;
      } finally {
        setCreating(false);
      }
    },
    [fetchList],
  );

  const updateTemplate = useCallback(
    async (id: string, dto: UpdatePromptTemplateDto): Promise<boolean> => {
      setUpdating(true);
      try {
        await promptTemplateApi.update(id, dto);
        message.success('保存成功');
        setEditing(null);
        await fetchList();
        return true;
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : '保存失败';
        message.error(msg);
        return false;
      } finally {
        setUpdating(false);
      }
    },
    [fetchList],
  );

  const deleteTemplate = useCallback(
    async (id: string): Promise<boolean> => {
      return new Promise((resolve) => {
        Modal.confirm({
          title: '删除模板',
          content: '确定删除该提示词模板吗？此操作不可恢复。',
          okText: '删除',
          okType: 'danger',
          cancelText: '取消',
          onOk: async () => {
            setDeleting(true);
            try {
              await promptTemplateApi.remove(id);
              message.success('已删除');
              await fetchList();
              resolve(true);
            } catch (error: unknown) {
              const msg = error instanceof Error ? error.message : '删除失败';
              message.error(msg);
              resolve(false);
            } finally {
              setDeleting(false);
            }
          },
          onCancel: () => resolve(false),
        });
      });
    },
    [fetchList],
  );

  return {
    tags,
    list,
    loading,
    activeTagId,
    setActiveTagId,
    createOpen,
    setCreateOpen,
    editing,
    setEditing,
    using,
    setUsing,
    creating,
    updating,
    deleting,
    tagSaving,
    refresh,
    createCategory,
    updateCategory,
    deleteCategory,
    createTemplate,
    updateTemplate,
    deleteTemplate,
  };
}
