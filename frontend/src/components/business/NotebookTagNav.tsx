import type { ReactElement } from 'react';
import { Button, Modal, Typography } from 'antd';
import {
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
  TagsOutlined,
} from '@ant-design/icons';
import { NotebookTagSticker } from '@/components/ui/NotebookTagSticker';
import type { Tag } from '@/types/api';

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
  return (
    <div className="border-b border-slate-200 px-2 py-2">
      <div className="mb-1 flex items-center justify-between px-1">
        <Typography.Text type="secondary" className="text-xs">
          标签
        </Typography.Text>
        <Button type="link" size="small" icon={<PlusOutlined />} onClick={onCreate}>
          新建
        </Button>
      </div>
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
    </div>
  );
}
