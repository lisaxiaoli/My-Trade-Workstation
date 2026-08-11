import { type ReactElement, type ReactNode } from 'react';
import { Button, Form, Input, Typography } from 'antd';
import type { FormListFieldData } from 'antd/es/form/FormList';
import {
  DeleteOutlined,
  MinusCircleOutlined,
  PlusOutlined,
} from '@ant-design/icons';
import type { ChecklistCheckPoint } from '@/types/api';

export interface ChecklistFieldFormValue {
  id?: string;
  fieldName: string;
  checkPoints: ChecklistCheckPoint[];
}

interface ChecklistFieldsEditorProps {
  fields: FormListFieldData[];
  add: (defaultValue?: ChecklistFieldFormValue) => void;
  remove: (index: number | number[]) => void;
  errors: ReactNode[];
  showFieldId?: boolean;
}

function emptyPoint(): ChecklistCheckPoint {
  return { text: '', important: false };
}

export function ChecklistFieldsEditor({
  fields,
  add,
  remove,
  errors,
  showFieldId = false,
}: ChecklistFieldsEditorProps): ReactElement {
  return (
    <div className="flex flex-col gap-3">
      <Typography.Text strong>字段列表</Typography.Text>
      {fields.map((field) => (
        <div
          key={field.key}
          className="rounded-lg border border-gray-200 bg-gray-50 p-3"
        >
          <div className="mb-2 flex items-center justify-between">
            <Typography.Text type="secondary">字段 {field.name + 1}</Typography.Text>
            {fields.length > 1 ? (
              <Button
                type="text"
                danger
                size="small"
                icon={<DeleteOutlined />}
                onClick={() => remove(field.name)}
              >
                移除字段
              </Button>
            ) : null}
          </div>

          {showFieldId ? (
            <Form.Item name={[field.name, 'id']} hidden>
              <Input />
            </Form.Item>
          ) : null}

          <Form.Item
            name={[field.name, 'fieldName']}
            label="字段名"
            rules={[{ required: true, message: '请输入字段名' }]}
          >
            <Input placeholder="例如：单价 / 收件人" maxLength={100} />
          </Form.Item>

          <Form.List
            name={[field.name, 'checkPoints']}
            rules={[
              {
                validator: async (_, value: ChecklistCheckPoint[] | undefined) => {
                  if (!value || value.length < 1) {
                    return Promise.reject(new Error('至少填写1条检查要点'));
                  }
                  return Promise.resolve();
                },
              },
            ]}
          >
            {(pointFields, pointOps, pointMeta) => (
              <div className="flex flex-col gap-2">
                <Typography.Text>检查要点</Typography.Text>
                {pointFields.map((pointField) => (
                  <div key={pointField.key} className="flex items-center gap-2">
                    <Form.Item name={[pointField.name, 'important']} hidden>
                      <Input />
                    </Form.Item>
                    <Form.Item
                      name={[pointField.name, 'text']}
                      rules={[{ required: true, message: '请输入检查要点' }]}
                      className="mb-0 flex-1"
                    >
                      <Input placeholder="请输入检查要点" />
                    </Form.Item>
                    {pointFields.length > 1 ? (
                      <MinusCircleOutlined
                        className="text-gray-400 hover:text-red-500"
                        onClick={() => pointOps.remove(pointField.name)}
                      />
                    ) : null}
                  </div>
                ))}
                <Button
                  type="dashed"
                  size="small"
                  onClick={() => pointOps.add(emptyPoint())}
                  icon={<PlusOutlined />}
                >
                  添加检查要点
                </Button>
                <Form.ErrorList errors={pointMeta.errors} />
              </div>
            )}
          </Form.List>
        </div>
      ))}
      <Button
        type="dashed"
        block
        icon={<PlusOutlined />}
        onClick={() => add({ fieldName: '', checkPoints: [emptyPoint()] })}
      >
        添加字段
      </Button>
      <Form.ErrorList errors={errors} />
    </div>
  );
}
