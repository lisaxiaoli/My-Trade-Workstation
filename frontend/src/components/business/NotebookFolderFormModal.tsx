import { useEffect, type ReactElement } from 'react';
import { Form, Input, Modal, Tooltip } from 'antd';
import { FolderFilled } from '@ant-design/icons';
import {
  DEFAULT_MORANDI_FOLDER_COLOR,
  MORANDI_FOLDER_COLORS,
} from '@/lib/morandi-tag-colors';

interface FolderFormValues {
  name: string;
  color: string;
}

export interface NotebookFolderFormResult {
  name: string;
  color: string;
}

interface NotebookFolderFormModalProps {
  open: boolean;
  title: string;
  initialName?: string;
  initialColor?: string;
  confirmLoading?: boolean;
  onCancel: () => void;
  onSubmit: (values: NotebookFolderFormResult) => Promise<boolean>;
}

export function NotebookFolderFormModal({
  open,
  title,
  initialName = '',
  initialColor = DEFAULT_MORANDI_FOLDER_COLOR,
  confirmLoading = false,
  onCancel,
  onSubmit,
}: NotebookFolderFormModalProps): ReactElement {
  const [form] = Form.useForm<FolderFormValues>();
  const selectedColor = Form.useWatch('color', form) ?? initialColor;

  useEffect(() => {
    if (open) {
      form.setFieldsValue({
        name: initialName,
        color: initialColor || DEFAULT_MORANDI_FOLDER_COLOR,
      });
    } else {
      form.resetFields();
    }
  }, [open, initialName, initialColor, form]);

  const handleOk = async (): Promise<void> => {
    const values = await form.validateFields();
    const ok = await onSubmit({
      name: values.name.trim(),
      color: values.color,
    });
    if (ok) {
      onCancel();
    }
  };

  return (
    <Modal
      title={title}
      open={open}
      onCancel={onCancel}
      onOk={() => void handleOk()}
      confirmLoading={confirmLoading}
      okText="确定"
      cancelText="取消"
      destroyOnClose
    >
      <Form form={form} layout="vertical" requiredMark={false} className="pt-2">
        <Form.Item
          name="name"
          label="分类名称"
          rules={[
            { required: true, message: '分类名称不能为空' },
            { max: 100, message: '分类名称最多100个字符' },
            {
              validator: async (_, value: string | undefined) => {
                if (value !== undefined && value.trim() === '') {
                  throw new Error('分类名称不能为空');
                }
              },
            },
          ]}
        >
          <Input
            autoFocus
            placeholder="请输入分类名称"
            maxLength={100}
            allowClear
            onPressEnter={() => void handleOk()}
          />
        </Form.Item>
        <Form.Item
          name="color"
          label="分类颜色（莫兰迪）"
          rules={[{ required: true, message: '请选择颜色' }]}
        >
          <div className="grid grid-cols-5 gap-2">
            {MORANDI_FOLDER_COLORS.map((item) => {
              const active = selectedColor === item.value;
              return (
                <Tooltip key={item.key} title={item.label}>
                  <button
                    type="button"
                    className={`flex h-9 items-center justify-center rounded-md border transition ${
                      active
                        ? 'border-slate-700 ring-2 ring-slate-300'
                        : 'border-slate-200 hover:border-slate-400'
                    }`}
                    onClick={() => form.setFieldValue('color', item.value)}
                    aria-label={item.label}
                  >
                    <FolderFilled style={{ color: item.value, fontSize: 20 }} />
                  </button>
                </Tooltip>
              );
            })}
          </div>
        </Form.Item>
      </Form>
    </Modal>
  );
}
