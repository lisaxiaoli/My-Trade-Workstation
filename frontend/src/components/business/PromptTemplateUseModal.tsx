import { useEffect, useMemo, useState, type ReactElement } from 'react';
import { Button, Form, Input, Modal, Typography, message } from 'antd';
import { CopyOutlined } from '@ant-design/icons';
import { renderPromptTemplate } from '@/lib/format-prompt-template';
import type { PromptTemplate } from '@/types/api';

interface PromptTemplateUseModalProps {
  open: boolean;
  item: PromptTemplate | null;
  onCancel: () => void;
}

export function PromptTemplateUseModal({
  open,
  item,
  onCancel,
}: PromptTemplateUseModalProps): ReactElement {
  const [values, setValues] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open || !item) {
      return;
    }
    const initial: Record<string, string> = {};
    for (const variable of item.variables) {
      initial[variable.key] = variable.sample ?? '';
    }
    setValues(initial);
  }, [open, item]);

  const preview = useMemo((): string => {
    if (!item) {
      return '';
    }
    return renderPromptTemplate(item.templateBody, values);
  }, [item, values]);

  const handleCopy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(preview);
      message.success('已复制到剪贴板');
    } catch {
      message.error('复制失败，请手动选择文本复制');
    }
  };

  return (
    <Modal
      title={item ? `使用：${item.title}` : '使用模板'}
      open={open}
      onCancel={onCancel}
      footer={[
        <Button key="cancel" onClick={onCancel}>
          关闭
        </Button>,
        <Button
          key="copy"
          type="primary"
          icon={<CopyOutlined />}
          onClick={() => void handleCopy()}
        >
          复制结果
        </Button>,
      ]}
      width={880}
      destroyOnClose
    >
      {!item ? null : (
        <div className="mt-2 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <Typography.Text strong className="mb-2 block">
              填写变量
            </Typography.Text>
            {item.variables.length === 0 ? (
              <Typography.Text type="secondary">
                该模板无变量，可直接复制右侧全文
              </Typography.Text>
            ) : (
              <Form layout="vertical">
                {item.variables.map((variable) => (
                  <Form.Item
                    key={variable.key}
                    label={variable.label}
                    className="mb-3"
                  >
                    <Input.TextArea
                      rows={2}
                      value={values[variable.key] ?? ''}
                      placeholder={`{{${variable.key}}}`}
                      onChange={(e) =>
                        setValues((prev) => ({
                          ...prev,
                          [variable.key]: e.target.value,
                        }))
                      }
                    />
                  </Form.Item>
                ))}
              </Form>
            )}
          </div>
          <div>
            <Typography.Text strong className="mb-2 block">
              预览
            </Typography.Text>
            <Input.TextArea
              rows={16}
              value={preview}
              readOnly
              className="font-mono text-sm"
            />
          </div>
        </div>
      )}
    </Modal>
  );
}
