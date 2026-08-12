import { useState, type ReactElement } from 'react';
import { Button, Modal } from 'antd';
import {
  DeleteOutlined,
  DownOutlined,
  EditOutlined,
  FolderFilled,
  PlusOutlined,
  RightOutlined,
} from '@ant-design/icons';
import {
  UNCATEGORIZED_FOLDER_COLOR,
  resolveFolderColor,
} from '@/lib/morandi-tag-colors';
import {
  UNCATEGORIZED_FOLDER_ID,
  type NotebookFolderFilter,
} from '@/lib/notebook';
import type { NotebookFolder } from '@/types/api';

const FOLDER_NAV_COLLAPSED_KEY = 'notebook-folder-nav-collapsed';

function readInitialCollapsed(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  return window.localStorage.getItem(FOLDER_NAV_COLLAPSED_KEY) === 'true';
}

interface NotebookFolderNavProps {
  folders: NotebookFolder[];
  filterFolderId: NotebookFolderFilter;
  onFilterChange: (value: NotebookFolderFilter) => void;
  onCreate: () => void;
  onEdit: (id: string, currentName: string, currentColor: string) => void;
  onDelete: (id: string) => void;
}

interface FolderNavItemProps {
  active: boolean;
  label: string;
  color?: string;
  count?: number;
  onClick: () => void;
  actions?: ReactElement;
}

function FolderNavItem({
  active,
  label,
  color,
  count,
  onClick,
  actions,
}: FolderNavItemProps): ReactElement {
  return (
    <div
      className={`group flex items-center gap-1 rounded-md px-2 py-1.5 text-sm transition-colors ${
        active
          ? 'bg-white font-medium text-slate-900 shadow-sm ring-1 ring-slate-200'
          : 'text-slate-600 hover:bg-white/80'
      }`}
    >
      <button type="button" className="flex min-w-0 flex-1 items-center gap-1.5 text-left" onClick={onClick}>
        <FolderFilled
          className="shrink-0 text-[15px] leading-none"
          style={{ color: color ?? UNCATEGORIZED_FOLDER_COLOR }}
        />
        <span className="truncate">{label}</span>
        {typeof count === 'number' ? (
          <span className="ml-auto shrink-0 text-[11px] text-slate-400">{count}</span>
        ) : null}
      </button>
      {actions}
    </div>
  );
}

export function NotebookFolderNav({
  folders,
  filterFolderId,
  onFilterChange,
  onCreate,
  onEdit,
  onDelete,
}: NotebookFolderNavProps): ReactElement {
  const [collapsed, setCollapsed] = useState(readInitialCollapsed);

  const toggleCollapsed = (): void => {
    setCollapsed((current) => {
      const next = !current;
      window.localStorage.setItem(FOLDER_NAV_COLLAPSED_KEY, String(next));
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
          title={collapsed ? '展开分类' : '收起分类'}
          onClick={toggleCollapsed}
        >
          {collapsed ? <RightOutlined /> : <DownOutlined />}
          <span>分类</span>
          <span className="text-[11px] text-slate-400">({folders.length})</span>
        </button>
        <Button type="link" size="small" icon={<PlusOutlined />} onClick={onCreate}>
          新建
        </Button>
      </div>
      {!collapsed ? (
        <div className="max-h-40 space-y-0.5 overflow-y-auto">
          <FolderNavItem
            active={filterFolderId === 'all'}
            label="全部笔记"
            color={UNCATEGORIZED_FOLDER_COLOR}
            onClick={() => onFilterChange('all')}
          />
          <FolderNavItem
            active={filterFolderId === UNCATEGORIZED_FOLDER_ID}
            label="未分类"
            color={UNCATEGORIZED_FOLDER_COLOR}
            onClick={() => onFilterChange(UNCATEGORIZED_FOLDER_ID)}
          />
          {folders.map((folder) => (
            <FolderNavItem
              key={folder.id}
              active={filterFolderId === folder.id}
              label={folder.name}
              color={resolveFolderColor(folder.color)}
              count={folder.notebookCount}
              onClick={() => onFilterChange(folder.id)}
              actions={
                <span className="flex shrink-0 items-center opacity-70 group-hover:opacity-100">
                  <Button
                    type="text"
                    size="small"
                    title="编辑分类"
                    icon={<EditOutlined />}
                    onClick={(event) => {
                      event.stopPropagation();
                      onEdit(folder.id, folder.name, resolveFolderColor(folder.color));
                    }}
                  />
                  <Button
                    type="text"
                    size="small"
                    danger
                    title="删除分类"
                    icon={<DeleteOutlined />}
                    onClick={(event) => {
                      event.stopPropagation();
                      Modal.confirm({
                        title: '删除分类',
                        content: `确认删除「${folder.name}」？分类内不能有笔记。`,
                        okText: '删除',
                        okType: 'danger',
                        cancelText: '取消',
                        onOk: () => onDelete(folder.id),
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
