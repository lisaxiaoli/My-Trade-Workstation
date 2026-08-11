import { useEffect, type ReactElement } from 'react';
import { Form, InputNumber, Modal } from 'antd';

const MIN_SIZE = 1;
const MAX_ROWS = 50;
const MAX_COLS = 20;

interface InsertTableFormValues {
  rows: number;
  cols: number;
}

export interface NotebookInsertTableResult {
  rows: number;
  cols: number;
  withHeaderRow: true;
}

interface NotebookInsertTableModalProps {
  open: boolean;
  onCancel: () => void;
  onSubmit: (values: NotebookInsertTableResult) => void;
}

export function NotebookInsertTableModal({
  open,
  onCancel,
  onSubmit,
}: NotebookInsertTableModalProps): ReactElement {
  const [form] = Form.useForm<InsertTableFormValues>();

  useEffect(() => {
    if (open) {
      form.setFieldsValue({ rows: 3, cols: 3 });
    } else {
      form.resetFields();
    }
  }, [open, form]);

  const handleOk = async (): Promise<void> => {
    const values = await form.validateFields();
    onSubmit({
      rows: values.rows,
      cols: values.cols,
      withHeaderRow: true,
    });
  };

  return (
    <Modal
      title="插入空表格"
      open={open}
      onCancel={onCancel}
      onOk={() => void handleOk()}
      okText="插入"
      cancelText="取消"
      destroyOnClose
    >
      <Form
        form={form}
        layout="vertical"
        requiredMark={false}
        className="pt-2"
        initialValues={{ rows: 3, cols: 3 }}
      >
        <Form.Item
          name="rows"
          label="行数"
          rules={[
            { required: true, message: '请输入行数' },
            {
              type: 'number',
              min: MIN_SIZE,
              max: MAX_ROWS,
              message: `行数为 ${MIN_SIZE}–${MAX_ROWS}`,
            },
          ]}
        >
          <InputNumber
            className="w-full"
            min={MIN_SIZE}
            max={MAX_ROWS}
            precision={0}
            placeholder="例如 3"
          />
        </Form.Item>
        <Form.Item
          name="cols"
          label="列数"
          rules={[
            { required: true, message: '请输入列数' },
            {
              type: 'number',
              min: MIN_SIZE,
              max: MAX_COLS,
              message: `列数为 ${MIN_SIZE}–${MAX_COLS}`,
            },
          ]}
        >
          <InputNumber
            className="w-full"
            min={MIN_SIZE}
            max={MAX_COLS}
            precision={0}
            placeholder="例如 3"
          />
        </Form.Item>
        <p className="mb-0 text-xs text-slate-400">
          默认首行为表头；行数 {MIN_SIZE}–{MAX_ROWS}，列数 {MIN_SIZE}–{MAX_COLS}
        </p>
      </Form>
    </Modal>
  );
}
