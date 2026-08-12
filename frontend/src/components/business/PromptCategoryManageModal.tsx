import type { ReactElement } from 'react';
import { Button, Empty, Modal, Space, Typography } from 'antd';
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import { DEFAULT_MORANDI_TAG_COLOR } from '@/lib/morandi-tag-colors';
import type { Tag } from '@/types/api';

interface PromptCategoryManageModalProps {
  open: boolean;
  tags: Tag[];
  onCancel: () => void;
  onCreate: () => void;
  onEdit: (tag: Tag) => void;
  onDelete: (tag: Tag) => void;
}

export function PromptCategoryManageModal({
  open,
  tags,
  onCancel,
  onCreate,
  onEdit,
  onDelete,
}: PromptCategoryManageModalProps): ReactElement {
  return (
    <Modal
      title="分类管理"
      open={open}
      onCancel={onCancel}
      footer={[
        <Button key="close" onClick={onCancel}>
          关闭
        </Button>,
        <Button key="create" type="primary" icon={<PlusOutlined />} onClick={onCreate}>
          新建分类
        </Button>,
      ]}
      destroyOnClose
      width={480}
    >
      {tags.length === 0 ? (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description="暂无分类，点击下方新建"
          className="py-6"
        />
      ) : (
        <div className="flex max-h-80 flex-col gap-2 overflow-y-auto py-1">
          {tags.map((tag) => (
            <div
              key={tag.id}
              className="flex items-center gap-3 rounded-lg border border-neutral-200 px-3 py-2.5"
            >
              <span
                className="h-4 w-4 shrink-0 rounded-full border border-black/5"
                style={{
                  backgroundColor: tag.color || DEFAULT_MORANDI_TAG_COLOR,
                }}
              />
              <Typography.Text className="min-w-0 flex-1" ellipsis>
                {tag.name}
              </Typography.Text>
              <Space size={4}>
                <Button
                  type="text"
                  size="small"
                  icon={<EditOutlined />}
                  onClick={() => onEdit(tag)}
                >
                  编辑
                </Button>
                <Button
                  type="text"
                  size="small"
                  danger
                  icon={<DeleteOutlined />}
                  onClick={() => onDelete(tag)}
                >
                  删除
                </Button>
              </Space>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}
