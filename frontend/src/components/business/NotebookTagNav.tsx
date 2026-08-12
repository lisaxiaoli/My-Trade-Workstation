import { useState, type ReactElement } from 'react';
import { Button, Modal } from 'antd';
import {
  DownOutlined,
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
  RightOutlined,
  TagsOutlined,
} from '@ant-design/icons';
import { NotebookTagSticker } from '@/components/ui/NotebookTagSticker';
import type { Tag } from '@/types/api';

const TAG_NAV_COLLAPSED_KEY = 'notebook-tag-nav-collapsed';

function readInitialCollapsed(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  return window.localStorage.getItem(TAG_NAV_COLLAPSED_KEY) === 'true';
}

interface NotebookTagNavProps {
  tags: Tag[];
  filterTagId: string | 'all';
  onFilterChange: (value: string | 'all') => void;
  onCreate: () => void;
  onEdit: (id: string, currentName: string, currentColor: string) => void;
  onDelete: (id: string) => void;
}

interface TagNavItemProps {
  active: boolean;
  label: string;
  color?: string;
  onClick: () => void;
  actions?: ReactElement;
}

function TagNavItem({
  active,
  label,
  color,
  onClick,
  actions,
}: TagNavItemProps): ReactElement {
  return (
    <div
      className={`group flex items-center gap-1 rounded-md px-2 py-1.5 text-sm transition-colors ${
        active
          ? 'bg-white font-medium text-slate-900 shadow-sm ring-1 ring-slate-200'
          : 'text-slate-600 hover:bg-white/80'
      }`}
    >
      <button type="button" className="flex min-w-0 flex-1 items-center gap-1.5 text-left" onClick={onClick}>
        {color ? (
          <NotebookTagSticker color={color} title={label} />
        ) : (
          <TagsOutlined className="shrink-0 text-slate-400" />
        )}
        <span className="truncate">{label}</span>
      </button>
      {actions}
    </div>
  );
}

export function NotebookTagNav({
  tags,
  filterTagId,
  onFilterChange,
  onCreate,
  onEdit,
  onDelete,
}: NotebookTagNavProps): ReactElement {
  const [collapsed, setCollapsed] = useState(readInitialCollapsed);

  const toggleCollapsed = (): void => {
    setCollapsed((current) => {
      const next = !current;
      window.localStorage.setItem(TAG_NAV_COLLAPSED_KEY, String(next));
      return next;
    });
  };

  return (
    <div className="border-b border-slate-200 px-2 py-2">
      <div
        className={`flex items-center justify-between px-1 ${
          collapsed ? '' : 'mb-1'
        }`}
      >
        <button
          type="button"
          className="flex min-w-0 items-center gap-1.5 rounded px-1 py-0.5 text-left text-xs text-slate-500 hover:bg-white/80 hover:text-slate-700"
          aria-expanded={!collapsed}
          title={collapsed ? '展开标签' : '收起标签'}
          onClick={toggleCollapsed}
        >
          {collapsed ? <RightOutlined /> : <DownOutlined />}
          <span>标签</span>
          <span className="text-[11px] text-slate-400">({tags.length})</span>
        </button>
        <Button type="link" size="small" icon={<PlusOutlined />} onClick={onCreate}>
          新建
        </Button>
      </div>
      {!collapsed ? (
        <div className="max-h-40 space-y-0.5 overflow-y-auto">
          <TagNavItem
            active={filterTagId === 'all'}
            label="全部标签"
            onClick={() => onFilterChange('all')}
          />
          {tags.map((tag) => (
            <TagNavItem
              key={tag.id}
              active={filterTagId === tag.id}
              label={tag.name}
              color={tag.color}
              onClick={() => onFilterChange(tag.id)}
              actions={
                <span className="flex shrink-0 items-center opacity-70 group-hover:opacity-100">
                  <Button
                    type="text"
                    size="small"
                    title="编辑标签"
                    icon={<EditOutlined />}
                    onClick={(event) => {
                      event.stopPropagation();
                      onEdit(tag.id, tag.name, tag.color);
                    }}
                  />
                  <Button
                    type="text"
                    size="small"
                    danger
                    title="删除标签"
                    icon={<DeleteOutlined />}
                    onClick={(event) => {
                      event.stopPropagation();
                      Modal.confirm({
                        title: '删除标签',
                        content: `确认删除「${tag.name}」？已关联笔记将取消该标签。`,
                        okText: '删除',
                        okType: 'danger',
                        cancelText: '取消',
                        onOk: () => onDelete(tag.id),
                      });
                    }}
                  />
                </span>
              }
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
