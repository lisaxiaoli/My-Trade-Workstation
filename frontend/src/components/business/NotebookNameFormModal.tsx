import { useEffect, type ReactElement } from 'react';
import { Form, Input, Modal } from 'antd';

interface NameFormValues {
  name: string;
}

interface NotebookNameFormModalProps {
  open: boolean;
  title: string;
  label?: string;
  placeholder?: string;
  initialName?: string;
  confirmLoading?: boolean;
  onCancel: () => void;
  onSubmit: (name: string) => Promise<boolean>;
}

export function NotebookNameFormModal({
  open,
  title,
  label = '名称',
  placeholder = '请输入名称',
  initialName = '',
  confirmLoading = false,
  onCancel,
  onSubmit,
}: NotebookNameFormModalProps): ReactElement {
  const [form] = Form.useForm<NameFormValues>();

  useEffect(() => {
    if (open) {
      form.setFieldsValue({ name: initialName });
    } else {
      form.resetFields();
    }
  }, [open, initialName, form]);

  const handleOk = async (): Promise<void> => {
    const values = await form.validateFields();
    const ok = await onSubmit(values.name.trim());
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
          label={label}
          rules={[
            { required: true, message: `${label}不能为空` },
            { max: 100, message: `${label}最多100个字符` },
            {
              validator: async (_, value: string | undefined) => {
                if (value !== undefined && value.trim() === '') {
                  throw new Error(`${label}不能为空`);
                }
              },
            },
          ]}
        >
          <Input
            autoFocus
            placeholder={placeholder}
            maxLength={100}
            allowClear
            onPressEnter={() => void handleOk()}
          />
        </Form.Item>
      </Form>
    </Modal>
  );
}
