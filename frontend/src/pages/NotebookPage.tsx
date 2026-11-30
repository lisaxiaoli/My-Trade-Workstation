import { useEffect, useState, type ReactElement } from 'react';
import {
  Button,
  Empty,
  Input,
  Select,
  Space,
  Spin,
  Switch,
  Typography,
  message,
} from 'antd';
import {
  DeleteOutlined,
  PartitionOutlined,
  PlusOutlined,
  SaveOutlined,
  FolderFilled,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { NotebookEditor } from '@/components/business/NotebookEditor';
import { NotebookBacklinks } from '@/components/business/NotebookBacklinks';
import { NotebookFolderFormModal, type NotebookFolderFormResult } from '@/components/business/NotebookFolderFormModal';
import { NotebookList } from '@/components/business/NotebookList';
import {
  NotebookTagFormModal,
  type NotebookTagFormResult,
} from '@/components/business/NotebookTagFormModal';
import { useNotebook } from '@/hooks/use-notebook';
import { useNotebookBacklinks } from '@/hooks/use-notebook-backlinks';
import {
  DEFAULT_MORANDI_FOLDER_COLOR,
  DEFAULT_MORANDI_TAG_COLOR,
  NOTEBOOK_MAX_TAGS,
  resolveFolderColor,
} from '@/lib/morandi-tag-colors';

type FolderModalState =
  | { kind: 'folder-create' }
  | { kind: 'folder-edit'; id: string; name: string; color: string }
  | null;

type TagModalState =
  | { kind: 'tag-create' }
  | { kind: 'tag-edit'; id: string; name: string; color: string }
  | null;

export function NotebookPage(): ReactElement {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [pendingFocusHeadingId, setPendingFocusHeadingId] = useState<string | null>(
    null,
  );
  const {
    tags,
    folders,
    items,
    total,
    listLoading,
    loadingMore,
    hasMore,
    detailLoading,
    saving,
    saveError,
    lastSavedAt,
    keyword,
    setKeyword,
    filterTagId,
    setFilterTagId,
    filterFolderId,
    setFilterFolderId,
    selectedId,
    draft,
    dirty,
    editorRevision,
    selectNotebook,
    createNotebook,
    deleteCurrent,
    patchDraft,
    saveNow,
    createTag,
    renameTag,
    deleteTag,
    createFolder,
    renameFolder,
    deleteFolder,
    refreshList,
    loadMore,
  } = useNotebook();

  const { items: backlinkItems, loading: backlinksLoading } = useNotebookBacklinks(
    selectedId,
    lastSavedAt,
  );

  const [folderModal, setFolderModal] = useState<FolderModalState>(null);
  const [tagModal, setTagModal] = useState<TagModalState>(null);
  const [nameSubmitting, setNameSubmitting] = useState(false);

  useEffect(() => {
    const id = searchParams.get('id');
    if (!id || id === selectedId) {
      return;
    }
    setPendingFocusHeadingId(null);
    void selectNotebook(id).then(() => {
      const next = new URLSearchParams(searchParams);
      next.delete('id');
      setSearchParams(next, { replace: true });
    });
  }, [searchParams, selectedId, selectNotebook, setSearchParams]);

  const saveStatusText = saving
    ? 'saving...'
    : saveError
      ? saveError
      : lastSavedAt
        ? `已保存 ${dayjs(lastSavedAt).format('HH:mm')}`
        : dirty
          ? '未保存'
          : '';

  const closeFolderModal = (): void => {
    if (nameSubmitting) {
      return;
    }
    setFolderModal(null);
  };

  const closeTagModal = (): void => {
    if (nameSubmitting) {
      return;
    }
    setTagModal(null);
  };

  const submitFolderModal = async (values: NotebookFolderFormResult): Promise<boolean> => {
    if (!folderModal) {
      return false;
    }
    setNameSubmitting(true);
    try {
      if (folderModal.kind === 'folder-create') {
        return (await createFolder(values.name, values.color)) !== null;
      }
      if (values.name === folderModal.name && values.color === folderModal.color) {
        return true;
      }
      return renameFolder(folderModal.id, values.name, values.color);
    } finally {
      setNameSubmitting(false);
    }
  };

  const submitTagModal = async (values: NotebookTagFormResult): Promise<boolean> => {
    if (!tagModal) {
      return false;
    }
    setNameSubmitting(true);
    try {
      if (tagModal.kind === 'tag-create') {
        const created = await createTag(values.name, values.color);
        if (!created) {
          return false;
        }
        if (draft) {
          if (draft.tagIds.length >= NOTEBOOK_MAX_TAGS) {
            message.info(`标签已创建；当前笔记已达 ${NOTEBOOK_MAX_TAGS} 个标签上限`);
          } else if (!draft.tagIds.includes(created.id)) {
            patchDraft({ tagIds: [...draft.tagIds, created.id] });
          }
        }
        return true;
      }
      if (values.name === tagModal.name && values.color === tagModal.color) {
        return true;
      }
      return renameTag(tagModal.id, values.name, values.color);
    } finally {
      setNameSubmitting(false);
    }
  };

  const handleDeleteTag = async (id: string): Promise<void> => {
    const ok = await deleteTag(id);
    if (ok && draft?.tagIds.includes(id)) {
      patchDraft({ tagIds: draft.tagIds.filter((tagId) => tagId !== id) });
    }
  };

  const folderModalMeta = ((): {
    title: string;
    initialName: string;
    initialColor: string;
  } => {
    if (folderModal?.kind === 'folder-create') {
      return {
        title: '新建分类',
        initialName: '',
        initialColor: DEFAULT_MORANDI_FOLDER_COLOR,
      };
    }
    if (folderModal?.kind === 'folder-edit') {
      return {
        title: '编辑分类',
        initialName: folderModal.name,
        initialColor: folderModal.color || DEFAULT_MORANDI_FOLDER_COLOR,
      };
    }
    return {
      title: '',
      initialName: '',
      initialColor: DEFAULT_MORANDI_FOLDER_COLOR,
    };
  })();

  const handleTagIdsChange = (tagIds: string[]): void => {
    if (tagIds.length > NOTEBOOK_MAX_TAGS) {
      message.warning(`每篇笔记最多挂 ${NOTEBOOK_MAX_TAGS} 个标签`);
      return;
    }
    patchDraft({ tagIds });
  };

  return (
    <div className="-m-6 flex h-[calc(100vh-112px)] min-h-[520px] overflow-hidden rounded-[inherit] bg-white">
      <div className="flex w-[300px] shrink-0 flex-col">
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-3 py-2.5">
          <Typography.Title level={5} className="!mb-0">
            笔记本
          </Typography.Title>
          <Space size={4}>
            <Button
              size="small"
              icon={<PartitionOutlined />}
              onClick={() =>
                navigate(
                  selectedId
                    ? `/notebooks/graph?focus=${selectedId}`
                    : '/notebooks/graph',
                )
              }
            >
              图谱
            </Button>
            <Button
              type="primary"
              size="small"
              icon={<PlusOutlined />}
              onClick={() => void createNotebook()}
            >
              新建
            </Button>
          </Space>
        </div>
        <div className="min-h-0 flex-1">
          <NotebookList
            items={items}
            tags={tags}
            folders={folders}
            total={total}
            loading={listLoading}
            loadingMore={loadingMore}
            hasMore={hasMore}
            selectedId={selectedId}
            keyword={keyword}
            filterTagId={filterTagId}
            filterFolderId={filterFolderId}
            onKeywordChange={setKeyword}
            onFilterTagChange={setFilterTagId}
            onFilterFolderChange={setFilterFolderId}
            onCreateFolder={() => setFolderModal({ kind: 'folder-create' })}
            onEditFolder={(id, currentName, currentColor) =>
              setFolderModal({
                kind: 'folder-edit',
                id,
                name: currentName,
                color: currentColor,
              })
            }
            onDeleteFolder={(id) => void deleteFolder(id)}
            onCreateTag={() => setTagModal({ kind: 'tag-create' })}
            onEditTag={(id, currentName, currentColor) =>
              setTagModal({
                kind: 'tag-edit',
                id,
                name: currentName,
                color: currentColor,
              })
            }
            onDeleteTag={(id) => void handleDeleteTag(id)}
            onSelect={(id) => {
              setPendingFocusHeadingId(null);
              void selectNotebook(id);
            }}
            onLoadMore={() => void loadMore()}
          />
        </div>
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        {!selectedId || !draft ? (
          <div className="flex flex-1 items-center justify-center">
            {detailLoading ? (
              <Spin tip="加载中…" />
            ) : (
              <Empty
                description="选择左侧笔记，或新建一篇"
                image={Empty.PRESENTED_IMAGE_SIMPLE}
              >
                <Button type="primary" icon={<PlusOutlined />} onClick={() => void createNotebook()}>
                  新建笔记
                </Button>
              </Empty>
            )}
          </div>
        ) : (
          <>
            <div className="space-y-2 border-b border-slate-200 px-4 py-3">
              <div className="flex items-start gap-3">
                <Input
                  className="min-w-0 flex-1 !text-lg !font-semibold"
                  variant="borderless"
                  placeholder="笔记标题"
                  value={draft.title}
                  onChange={(event) => patchDraft({ title: event.target.value })}
                />
                <Typography.Text
                  type={saveError ? 'danger' : 'secondary'}
                  className="shrink-0 whitespace-nowrap pt-2 text-xs"
                >
                  {saveStatusText}
                </Typography.Text>
                <Space>
                  <Button
                    icon={<SaveOutlined />}
                    loading={saving}
                    onClick={() => void saveNow()}
                  >
                    保存
                  </Button>
                  <Button
                    danger
                    icon={<DeleteOutlined />}
                    onClick={() => void deleteCurrent()}
                  >
                    删除
                  </Button>
                </Space>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Select
                  allowClear
                  className="w-[160px]"
                  placeholder="所属分类"
                  value={draft.folderId ?? undefined}
                  onChange={(value: string | undefined) =>
                    patchDraft({ folderId: value ?? null })
                  }
                  options={folders.map((folder) => ({
                    value: folder.id,
                    label: (
                      <span className="inline-flex items-center gap-2">
                        <FolderFilled
                          className="text-sm"
                          style={{ color: resolveFolderColor(folder.color) }}
                        />
                        {folder.name}
                      </span>
                    ),
                  }))}
                />
                <Select
                  mode="multiple"
                  allowClear
                  maxCount={NOTEBOOK_MAX_TAGS}
                  className="min-w-[200px] flex-1"
                  placeholder={`选择标签（最多 ${NOTEBOOK_MAX_TAGS} 个）`}
                  value={draft.tagIds}
                  onChange={handleTagIdsChange}
                  optionRender={(option) => {
                    const tag = tags.find((item) => item.id === option.value);
                    return (
                      <span className="flex items-center gap-2">
                        <span
                          className="inline-block h-3.5 w-2.5 shrink-0"
                          style={{
                            backgroundColor: tag?.color ?? DEFAULT_MORANDI_TAG_COLOR,
                            clipPath:
                              'polygon(0 0, 100% 0, 100% 100%, 50% 78%, 0 100%)',
                          }}
                        />
                        {option.label}
                      </span>
                    );
                  }}
                  options={tags.map((tag) => ({ value: tag.id, label: tag.name }))}
                  dropdownRender={(menu) => (
                    <div>
                      {menu}
                      <div className="border-t border-slate-100 p-2">
                        <Button
                          type="link"
                          size="small"
                          icon={<PlusOutlined />}
                          onClick={() => setTagModal({ kind: 'tag-create' })}
                        >
                          新建标签
                        </Button>
                      </div>
                    </div>
                  )}
                />
                <div className="flex items-center gap-2 text-sm text-slate-600">
                  <span>置顶</span>
                  <Switch
                    checked={draft.isPinned}
                    onChange={(checked) => patchDraft({ isPinned: checked })}
                  />
                </div>
              </div>
            </div>

            {detailLoading ? (
              <div className="flex flex-1 items-center justify-center">
                <Spin />
              </div>
            ) : (
              <div className="flex min-h-0 flex-1 flex-col">
                <NotebookEditor
                  notebookId={selectedId}
                  notebookTitle={draft.title}
                  editorRevision={editorRevision}
                  content={draft.content}
                  folderId={draft.folderId}
                  focusHeadingId={pendingFocusHeadingId}
                  onContentChange={(content) => patchDraft({ content })}
                  onOpenNotebook={(id, headingId) => {
                    setPendingFocusHeadingId(headingId ?? null);
                    void selectNotebook(id);
                  }}
                  onFocusHeadingDone={() => setPendingFocusHeadingId(null)}
                  onNotebookCreated={() => {
                    void refreshList();
                  }}
                />
                <NotebookBacklinks
                  items={backlinkItems}
                  loading={backlinksLoading}
                  onOpen={(id) => {
                    setPendingFocusHeadingId(null);
                    void selectNotebook(id);
                  }}
                />
              </div>
            )}
          </>
        )}
      </div>

      <NotebookFolderFormModal
        open={folderModal !== null}
        title={folderModalMeta.title}
        initialName={folderModalMeta.initialName}
        initialColor={folderModalMeta.initialColor}
        confirmLoading={nameSubmitting}
        onCancel={closeFolderModal}
        onSubmit={submitFolderModal}
      />
      <NotebookTagFormModal
        open={tagModal !== null}
        title={tagModal?.kind === 'tag-edit' ? '编辑标签' : '新建标签'}
        initialName={tagModal?.kind === 'tag-edit' ? tagModal.name : ''}
        initialColor={
          tagModal?.kind === 'tag-edit' ? tagModal.color : DEFAULT_MORANDI_TAG_COLOR
        }
        confirmLoading={nameSubmitting}
        onCancel={closeTagModal}
        onSubmit={submitTagModal}
      />
    </div>
  );
}
