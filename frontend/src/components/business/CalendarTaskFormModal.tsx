import { useEffect, type ReactElement } from 'react';
import { DatePicker, Form, Input, Modal } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import type {
  CalendarTask,
  CalendarTaskPriority,
  CreateCalendarTaskDto,
  UpdateCalendarTaskDto,
} from '@/types/api';
import {
  PRIORITY_BG,
  PRIORITY_COLOR,
  PRIORITY_OPTIONS,
} from '@/lib/calendar-priority';

interface TaskFormValues {
  title: string;
  dueAt: Dayjs;
  priority: CalendarTaskPriority;
  remark?: string;
}

interface CalendarTaskFormModalProps {
  open: boolean;
  saving: boolean;
  selectedDate: Dayjs;
  editingTask: CalendarTask | null;
  onCancel: () => void;
  onCreate: (dto: CreateCalendarTaskDto) => Promise<boolean>;
  onUpdate: (id: string, dto: UpdateCalendarTaskDto) => Promise<boolean>;
}

interface PriorityPickerProps {
  value?: CalendarTaskPriority;
  onChange?: (value: CalendarTaskPriority) => void;
}

function PriorityPicker({ value, onChange }: PriorityPickerProps): ReactElement {
  return (
    <div className="flex flex-wrap gap-2">
      {PRIORITY_OPTIONS.map((option) => {
        const selected = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange?.(option.value)}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition-all ${
              selected ? 'ring-2 ring-offset-1' : 'opacity-80 hover:opacity-100'
            }`}
            style={{
              color: PRIORITY_COLOR[option.value],
              backgroundColor: PRIORITY_BG[option.value],
              ['--tw-ring-color' as string]: PRIORITY_COLOR[option.value],
            }}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export function CalendarTaskFormModal({
  open,
  saving,
  selectedDate,
  editingTask,
  onCancel,
  onCreate,
  onUpdate,
}: CalendarTaskFormModalProps): ReactElement {
  const [form] = Form.useForm<TaskFormValues>();
  const isEdit = !!editingTask;

  useEffect(() => {
    if (!open) {
      return;
    }

    if (editingTask) {
      form.setFieldsValue({
        title: editingTask.title,
        dueAt: dayjs(editingTask.dueAt),
        priority: editingTask.priority,
        remark: editingTask.remark ?? undefined,
      });
      return;
    }

    form.setFieldsValue({
      title: '',
      dueAt: selectedDate.hour(18).minute(0).second(0),
      priority: 'p2',
      remark: undefined,
    });
  }, [open, editingTask, selectedDate, form]);

  const handleOk = async (): Promise<void> => {
    const values = await form.validateFields();
    // 挂靠日与截止时间的日期部分保持一致，避免改截止日后面板不刷新
    const taskDate = values.dueAt.format('YYYY-MM-DD');
    const dueAt = values.dueAt.toISOString();

    if (editingTask) {
      await onUpdate(editingTask.id, {
        title: values.title.trim(),
        dueAt,
        priority: values.priority,
        // 空字符串写入后端，避免 undefined 被 JSON 省略导致旧备注残留
        remark: (values.remark ?? '').trim(),
        taskDate,
      });
      return;
    }

    await onCreate({
      title: values.title.trim(),
      dueAt,
      priority: values.priority,
      remark: (values.remark ?? '').trim() || undefined,
      taskDate,
    });
  };

  return (
    <Modal
      title={isEdit ? '编辑任务' : '新建任务'}
      open={open}
      onCancel={onCancel}
      onOk={() => void handleOk()}
      confirmLoading={saving}
      destroyOnClose
      okText={isEdit ? '保存' : '创建'}
      cancelText="取消"
    >
      <Form form={form} layout="vertical" className="mt-4">
        <Form.Item
          name="title"
          label="任务标题"
          rules={[{ required: true, message: '请输入任务标题' }]}
        >
          <Input placeholder="例如：跟进客户报价" maxLength={200} />
        </Form.Item>

        <Form.Item
          name="dueAt"
          label="截止时间"
          rules={[{ required: true, message: '请选择截止时间' }]}
        >
          <DatePicker showTime={{ format: 'HH:mm' }} format="YYYY-MM-DD HH:mm" className="w-full" />
        </Form.Item>

        <Form.Item
          name="priority"
          label="优先级"
          rules={[{ required: true, message: '请选择优先级' }]}
        >
          <PriorityPicker />
        </Form.Item>

        <Form.Item name="remark" label="备注">
          <Input.TextArea placeholder="可选" rows={3} maxLength={500} showCount />
        </Form.Item>
      </Form>
    </Modal>
  );
}
