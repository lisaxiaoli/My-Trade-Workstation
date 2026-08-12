import type { ReactElement } from 'react';
import { Button, Card, Space, Tag, Typography } from 'antd';
import {
  CopyOutlined,
  DeleteOutlined,
  EditOutlined,
  PlayCircleOutlined,
} from '@ant-design/icons';
import type { PromptTemplate } from '@/types/api';

interface PromptTemplateCardProps {
  item: PromptTemplate;
  onUse: (item: PromptTemplate) => void;
  onEdit: (item: PromptTemplate) => void;
  onDelete: (id: string) => void;
}

function snippet(text: string, max = 120): string {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (normalized.length <= max) {
    return normalized;
  }
  return `${normalized.slice(0, max)}…`;
}

export function PromptTemplateCard({
  item,
  onUse,
  onEdit,
  onDelete,
}: PromptTemplateCardProps): ReactElement {
  return (
    <Card
      size="small"
      className="h-full"
      title={
        <div className="flex items-center gap-2 pr-2">
          <span
            className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: item.tag.color }}
          />
          <Typography.Text strong ellipsis className="flex-1">
            {item.title}
          </Typography.Text>
        </div>
      }
      extra={
        <Tag
          style={{
            marginInlineEnd: 0,
            color: '#5c5c5c',
            backgroundColor: item.tag.color || '#F8C8DC',
            borderColor: 'transparent',
          }}
        >
          {item.tag.name}
        </Tag>
      }
      actions={[
        <Button
          key="use"
          type="link"
          icon={<PlayCircleOutlined />}
          onClick={() => onUse(item)}
        >
          使用
        </Button>,
        <Button
          key="edit"
          type="link"
          icon={<EditOutlined />}
          onClick={() => onEdit(item)}
        >
          编辑
        </Button>,
        <Button
          key="delete"
          type="link"
          danger
          icon={<DeleteOutlined />}
          onClick={() => onDelete(item.id)}
        >
          删除
        </Button>,
      ]}
    >
      <Space direction="vertical" size={8} className="w-full">
        <Typography.Text type="secondary" className="text-xs">
          {item.variables.length} 个变量
        </Typography.Text>
        <Typography.Paragraph
          type="secondary"
          className="mb-0 text-sm"
          ellipsis={{ rows: 3 }}
        >
          {snippet(item.templateBody)}
        </Typography.Paragraph>
        <Typography.Text type="secondary" className="text-xs">
          <CopyOutlined className="mr-1" />
          更新于 {new Date(item.updatedAt).toLocaleString()}
        </Typography.Text>
      </Space>
    </Card>
  );
}
