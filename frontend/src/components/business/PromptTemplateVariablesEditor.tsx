import type { ReactElement } from 'react';
import { Button, Input, Table, Typography } from 'antd';
import type { PromptTemplateVariable } from '@/types/api';

interface PromptTemplateVariablesEditorProps {
  variables: PromptTemplateVariable[];
  onRenameKey: (oldKey: string, newKey: string) => void;
  onLabelChange: (key: string, label: string) => void;
  onSampleChange: (key: string, sample: string) => void;
  onRemove: (key: string) => void;
}

export function PromptTemplateVariablesEditor({
  variables,
  onRenameKey,
  onLabelChange,
  onSampleChange,
  onRemove,
}: PromptTemplateVariablesEditorProps): ReactElement {
  if (variables.length === 0) {
    return <Typography.Text type="secondary">暂无变量</Typography.Text>;
  }

  return (
    <Table
      size="small"
      pagination={false}
      rowKey="key"
      dataSource={variables}
      columns={[
        {
          title: 'Key',
          dataIndex: 'key',
          width: 140,
          render: (key: string) => (
            <Input
              size="small"
              defaultValue={key}
              onBlur={(e) => onRenameKey(key, e.target.value)}
            />
          ),
        },
        {
          title: '名称',
          dataIndex: 'label',
          render: (label: string, record: PromptTemplateVariable) => (
            <Input
              size="small"
              value={label}
              onChange={(e) => onLabelChange(record.key, e.target.value)}
            />
          ),
        },
        {
          title: '示例',
          dataIndex: 'sample',
          render: (sample: string | undefined, record: PromptTemplateVariable) => (
            <Input
              size="small"
              value={sample ?? ''}
              onChange={(e) => onSampleChange(record.key, e.target.value)}
            />
          ),
        },
        {
          title: '操作',
          width: 80,
          render: (_: unknown, record: PromptTemplateVariable) => (
            <Button
              type="link"
              danger
              size="small"
              onClick={() => onRemove(record.key)}
            >
              移除
            </Button>
          ),
        },
      ]}
    />
  );
}
