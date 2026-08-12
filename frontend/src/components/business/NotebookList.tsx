import { useState, type ReactElement } from 'react';
import { Button, Empty, Input, Spin, Tag, Typography } from 'antd';
import {
  DownOutlined,
  PushpinFilled,
  RightOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { NotebookFolderNav } from '@/components/business/NotebookFolderNav';
import { NotebookTagNav } from '@/components/business/NotebookTagNav';
import { NotebookTagSticker } from '@/components/ui/NotebookTagSticker';
import { NOTEBOOK_MAX_TAGS } from '@/lib/morandi-tag-colors';
import type { NotebookFolderFilter } from '@/lib/notebook';
import type { NotebookFolder, NotebookListItem, Tag as TagType } from '@/types/api';

const NOTEBOOK_LIST_COLLAPSED_KEY = 'notebook-list-collapsed';

function readInitialCollapsed(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  return window.localStorage.getItem(NOTEBOOK_LIST_COLLAPSED_KEY) === 'true';
}

interface NotebookListProps {
  items: NotebookListItem[];
  tags: TagType[];
  folders: NotebookFolder[];
  total: number;
  loading: boolean;
  loadingMore: boolean;
  hasMore: boolean;
  selectedId: string | null;
  keyword: string;
  filterTagId: string | 'all';
  filterFolderId: NotebookFolderFilter;
  onKeywordChange: (value: string) => void;
  onFilterTagChange: (value: string | 'all') => void;
  onFilterFolderChange: (value: NotebookFolderFilter) => void;
  onCreateFolder: () => void;
  onEditFolder: (id: string, currentName: string, currentColor: string) => void;
  onDeleteFolder: (id: string) => void;
  onCreateTag: () => void;
  onEditTag: (id: string, currentName: string, currentColor: string) => void;
  onDeleteTag: (id: string) => void;
  onSelect: (id: string) => void;
  onLoadMore: () => void;
}

export function NotebookList({
  items,
  tags,
  folders,
  total,
  loading,
  loadingMore,
  hasMore,
  selectedId,
  keyword,
  filterTagId,
  filterFolderId,
  onKeywordChange,
  onFilterTagChange,
  onFilterFolderChange,
  onCreateFolder,
  onEditFolder,
  onDeleteFolder,
  onCreateTag,
  onEditTag,
  onDeleteTag,
  onSelect,
  onLoadMore,
}: NotebookListProps): ReactElement {
  const [collapsed, setCollapsed] = useState(readInitialCollapsed);

  const toggleCollapsed = (): void => {
    setCollapsed((current) => {
      const next = !current;
      window.localStorage.setItem(NOTEBOOK_LIST_COLLAPSED_KEY, String(next));
      return next;
    });
  };

  return (
    <div className="flex h-full min-h-0 flex-col border-r border-slate-200 bg-slate-50/60">
      <NotebookFolderNav
        folders={folders}
        filterFolderId={filterFolderId}
        onFilterChange={onFilterFolderChange}
        onCreate={onCreateFolder}
        onEdit={onEditFolder}
        onDelete={onDeleteFolder}
      />
      <NotebookTagNav
        tags={tags}
        filterTagId={filterTagId}
        onFilterChange={onFilterTagChange}
        onCreate={onCreateTag}
        onEdit={onEditTag}
        onDelete={onDeleteTag}
      />

      <div className="flex items-center justify-between border-b border-slate-200 px-3 py-2">
        <button
          type="button"
          className="flex min-w-0 items-center gap-1.5 rounded px-1 py-0.5 text-left text-xs text-slate-500 hover:bg-white/80 hover:text-slate-700"
          aria-expanded={!collapsed}
          title={collapsed ? '展开笔记列表' : '收起笔记列表'}
          onClick={toggleCollapsed}
        >
          {collapsed ? <RightOutlined /> : <DownOutlined />}
          <span>笔记</span>
          <span className="text-[11px] text-slate-400">({total})</span>
        </button>
        {!collapsed ? (
          <Typography.Text type="secondary" className="text-[11px]">
            已加载 {items.length} / {total}
          </Typography.Text>
        ) : null}
      </div>

      {!collapsed ? (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="border-b border-slate-200 p-3">
            <Input
              allowClear
              prefix={<SearchOutlined className="text-slate-400" />}
              placeholder="搜索标题或正文"
              value={keyword}
              onChange={(event) => onKeywordChange(event.target.value)}
            />
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden p-2 pl-4">
            {loading ? (
              <div className="flex justify-center py-10">
                <Spin />
              </div>
            ) : items.length === 0 ? (
              <Empty className="py-10" description="暂无笔记" image={Empty.PRESENTED_IMAGE_SIMPLE} />
            ) : (
              <>
                <ul className="space-y-2">
                  {items.map((item) => {
                    const active = item.id === selectedId;
                    const stickers = item.tags.slice(0, NOTEBOOK_MAX_TAGS);
                    return (
                      <li key={item.id} className="relative">
                        {stickers.length > 0 ? (
                          <div
                            className="pointer-events-none absolute top-2 left-0 z-10 flex -translate-x-[calc(100%-3px)] flex-col gap-[3px]"
                            aria-hidden
                          >
                            {stickers.map((tag) => (
                              <NotebookTagSticker
                                key={tag.id}
                                variant="edge"
                                color={tag.color}
                                title={tag.name}
                              />
                            ))}
                          </div>
                        ) : null}
                        <button
                          type="button"
                          className={`relative z-0 w-full rounded-lg px-3 py-2.5 text-left transition-colors ${
                            active
                              ? 'bg-white shadow-sm ring-1 ring-slate-200'
                              : 'bg-white/70 hover:bg-white'
                          }`}
                          onClick={() => onSelect(item.id)}
                        >
                          <div className="flex items-start gap-1.5">
                            {item.isPinned ? (
                              <PushpinFilled className="mt-0.5 shrink-0 text-amber-500" />
                            ) : null}
                            <div className="min-w-0 flex-1">
                              <div className="truncate text-sm font-medium text-slate-800">
                                {item.title || '无标题笔记'}
                              </div>
                              <div className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-slate-500">
                                {item.plainText || '暂无正文'}
                              </div>
                              <div className="mt-1.5 flex flex-wrap items-center gap-1">
                                {item.folder ? (
                                  <Tag className="m-0 text-[11px]" color="blue">
                                    {item.folder.name}
                                  </Tag>
                                ) : null}
                                {item.tags.slice(0, NOTEBOOK_MAX_TAGS).map((tag) => (
                                  <Tag
                                    key={tag.id}
                                    className="m-0 text-[11px]"
                                    style={{
                                      color: '#475569',
                                      backgroundColor: `${tag.color}55`,
                                      borderColor: tag.color,
                                    }}
                                  >
                                    {tag.name}
                                  </Tag>
                                ))}
                                <span className="ml-auto text-[11px] text-slate-400">
                                  {dayjs(item.updatedAt).format('MM-DD HH:mm')}
                                </span>
                              </div>
                            </div>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
                <div className="py-3 text-center">
                  {hasMore ? (
                    <Button type="link" loading={loadingMore} onClick={onLoadMore}>
                      加载更多
                    </Button>
                  ) : (
                    <Typography.Text type="secondary" className="text-xs">
                      已全部加载
                    </Typography.Text>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
