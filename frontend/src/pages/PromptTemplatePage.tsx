import { useState, type ReactElement } from 'react';
import { Button, Empty, Space, Spin, Tabs, Typography } from 'antd';
import {
  EditOutlined,
  PictureOutlined,
  PlusOutlined,
  SettingOutlined,
} from '@ant-design/icons';
import { PromptTemplateCard } from '@/components/business/PromptTemplateCard';
import { PromptTemplateFormModal } from '@/components/business/PromptTemplateFormModal';
import { PromptTemplateUseModal } from '@/components/business/PromptTemplateUseModal';
import { PromptCategoryManageModal } from '@/components/business/PromptCategoryManageModal';
import {
  NotebookTagFormModal,
  type NotebookTagFormResult,
} from '@/components/business/NotebookTagFormModal';
import { usePromptTemplate } from '@/hooks/use-prompt-template';
import { DEFAULT_MORANDI_TAG_COLOR } from '@/lib/morandi-tag-colors';
import type { CreatePromptTemplateDto, Tag } from '@/types/api';

type CategoryModalState =
  | { mode: 'create' }
  | { mode: 'edit'; tag: Tag }
  | null;

function CategoryTabLabel({
  name,
  color,
}: {
  name: string;
  color: string;
}): ReactElement {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        className="inline-block h-2.5 w-2.5 rounded-full border border-black/5"
        style={{ backgroundColor: color || DEFAULT_MORANDI_TAG_COLOR }}
      />
      {name}
    </span>
  );
}

export function PromptTemplatePage(): ReactElement {
  const {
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
    createCategory,
    updateCategory,
    deleteCategory,
    createTemplate,
    updateTemplate,
    deleteTemplate,
  } = usePromptTemplate();

  const [categoryModal, setCategoryModal] = useState<CategoryModalState>(null);
  const [manageOpen, setManageOpen] = useState(false);
  const [createdCategoryId, setCreatedCategoryId] = useState<string | null>(null);

  const activeTag =
    activeTagId === 'all'
      ? null
      : (tags.find((tag) => tag.id === activeTagId) ?? null);

  const handleCreate = async (dto: CreatePromptTemplateDto): Promise<boolean> => {
    return createTemplate(dto);
  };

  const handleUpdate = async (dto: CreatePromptTemplateDto): Promise<boolean> => {
    if (!editing) {
      return false;
    }
    return updateTemplate(editing.id, dto);
  };

  const handleCategorySubmit = async (
    values: NotebookTagFormResult,
  ): Promise<boolean> => {
    if (!categoryModal) {
      return false;
    }
    if (categoryModal.mode === 'create') {
      const tag = await createCategory(values);
      if (!tag) {
        return false;
      }
      if (createOpen || editing) {
        setCreatedCategoryId(tag.id);
      }
      return true;
    }
    return updateCategory(categoryModal.tag.id, values);
  };

  const openCreateCategory = (): void => {
    setManageOpen(false);
    setCategoryModal({ mode: 'create' });
  };

  const openEditCategory = (tag: Tag): void => {
    setManageOpen(false);
    setCategoryModal({ mode: 'edit', tag });
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Typography.Title level={4} className="mb-1">
            提示词模板
          </Typography.Title>
          <Typography.Text type="secondary">
            上传提示词截图，豆包自动提取并格式化为可填变量的模板
          </Typography.Text>
        </div>
        <Space wrap>
          <Button
            type="primary"
            icon={<PictureOutlined />}
            onClick={() => setCreateOpen(true)}
          >
            从图片新建
          </Button>
          <Button icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>
            粘贴新建
          </Button>
        </Space>
      </div>

      <div className="flex flex-col gap-5 rounded-xl border border-neutral-200 bg-white p-4 sm:p-5">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Typography.Text type="secondary" className="text-sm">
              按分类筛选
            </Typography.Text>
            <Space size="middle" wrap>
              {activeTag ? (
                <Button
                  icon={<EditOutlined />}
                  onClick={() => openEditCategory(activeTag)}
                >
                  编辑当前分类
                </Button>
              ) : null}
              <Button
                type="dashed"
                icon={<PlusOutlined />}
                onClick={openCreateCategory}
              >
                新建分类
              </Button>
              <Button
                icon={<SettingOutlined />}
                onClick={() => setManageOpen(true)}
              >
                分类管理
              </Button>
            </Space>
          </div>

          <Tabs
            className="prompt-category-tabs mb-0"
            activeKey={activeTagId}
            onChange={(key) => setActiveTagId(key as string | 'all')}
            items={[
              { key: 'all', label: '全部' },
              ...tags.map((tag) => ({
                key: tag.id,
                label: (
                  <CategoryTabLabel
                    name={tag.name}
                    color={tag.color || DEFAULT_MORANDI_TAG_COLOR}
                  />
                ),
              })),
            ]}
          />
        </div>

        <div className="border-t border-neutral-100 pt-5">
          <Spin spinning={loading || deleting}>
            {list.length === 0 ? (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={
                  <span>
                    暂无模板。点击「从图片新建」，上传提示词截图即可自动生成。
                  </span>
                }
              >
                <Button
                  type="primary"
                  icon={<PictureOutlined />}
                  onClick={() => setCreateOpen(true)}
                >
                  从图片新建
                </Button>
              </Empty>
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                {list.map((item) => (
                  <PromptTemplateCard
                    key={item.id}
                    item={item}
                    onUse={setUsing}
                    onEdit={setEditing}
                    onDelete={(id) => {
                      void deleteTemplate(id);
                    }}
                  />
                ))}
              </div>
            )}
          </Spin>
        </div>
      </div>

      <PromptTemplateFormModal
        open={createOpen}
        mode="create"
        tags={tags}
        confirmLoading={creating}
        createdCategoryId={createdCategoryId}
        onCancel={() => setCreateOpen(false)}
        onSubmit={handleCreate}
        onRequestCreateCategory={openCreateCategory}
        onConsumedCreatedCategory={() => setCreatedCategoryId(null)}
      />

      <PromptTemplateFormModal
        open={!!editing}
        mode="edit"
        initial={editing}
        tags={tags}
        confirmLoading={updating}
        createdCategoryId={createdCategoryId}
        onCancel={() => setEditing(null)}
        onSubmit={handleUpdate}
        onRequestCreateCategory={openCreateCategory}
        onConsumedCreatedCategory={() => setCreatedCategoryId(null)}
      />

      <PromptTemplateUseModal
        open={!!using}
        item={using}
        onCancel={() => setUsing(null)}
      />

      <PromptCategoryManageModal
        open={manageOpen}
        tags={tags}
        onCancel={() => setManageOpen(false)}
        onCreate={openCreateCategory}
        onEdit={openEditCategory}
        onDelete={(tag) => {
          void deleteCategory(tag.id);
        }}
      />

      <NotebookTagFormModal
        open={!!categoryModal}
        title={categoryModal?.mode === 'edit' ? '编辑分类' : '新建分类'}
        nameLabel="分类名称"
        colorLabel="分类颜色（马卡龙）"
        initialName={
          categoryModal?.mode === 'edit' ? categoryModal.tag.name : ''
        }
        initialColor={
          categoryModal?.mode === 'edit'
            ? categoryModal.tag.color
            : DEFAULT_MORANDI_TAG_COLOR
        }
        confirmLoading={tagSaving}
        onCancel={() => setCategoryModal(null)}
        onSubmit={handleCategorySubmit}
      />
    </div>
  );
}
