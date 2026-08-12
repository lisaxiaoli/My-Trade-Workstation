import { useEffect, type ReactElement } from 'react';
import { Form, Input, Modal, Tooltip } from 'antd';
import {
  DEFAULT_MORANDI_TAG_COLOR,
  MORANDI_TAG_COLORS,
} from '@/lib/morandi-tag-colors';

interface TagFormValues {
  name: string;
  color: string;
}

export interface NotebookTagFormResult {
  name: string;
  color: string;
}

interface NotebookTagFormModalProps {
  open: boolean;
  title: string;
  nameLabel?: string;
  colorLabel?: string;
  initialName?: string;
  initialColor?: string;
  confirmLoading?: boolean;
  onCancel: () => void;
  onSubmit: (values: NotebookTagFormResult) => Promise<boolean>;
}

export function NotebookTagFormModal({
  open,
  title,
  nameLabel = '标签名称',
  colorLabel = '索引贴颜色（马卡龙）',
  initialName = '',
  initialColor = DEFAULT_MORANDI_TAG_COLOR,
  confirmLoading = false,
  onCancel,
  onSubmit,
}: NotebookTagFormModalProps): ReactElement {
  const [form] = Form.useForm<TagFormValues>();
  const selectedColor = Form.useWatch('color', form) ?? initialColor;

  useEffect(() => {
    if (open) {
      form.setFieldsValue({
        name: initialName,
        color: initialColor || DEFAULT_MORANDI_TAG_COLOR,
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
          label={nameLabel}
          rules={[
            { required: true, message: `${nameLabel}不能为空` },
            { max: 100, message: `${nameLabel}最多100个字符` },
            {
              validator: async (_, value: string | undefined) => {
                if (value !== undefined && value.trim() === '') {
                  throw new Error(`${nameLabel}不能为空`);
                }
              },
            },
          ]}
        >
          <Input
            autoFocus
            placeholder={`请输入${nameLabel}`}
            maxLength={100}
            allowClear
            onPressEnter={() => void handleOk()}
          />
        </Form.Item>
        <Form.Item
          name="color"
          label={colorLabel}
          rules={[{ required: true, message: '请选择颜色' }]}
        >
          <div className="grid grid-cols-5 gap-2">
            {MORANDI_TAG_COLORS.map((item) => {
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
                    <span
                      className="h-5 w-4 rounded-sm shadow-sm"
                      style={{
                        backgroundColor: item.value,
                        clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 78%, 0 100%)',
                      }}
                    />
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
