import type { ReactElement } from 'react';
import { Button, Checkbox, Empty, Modal, Typography } from 'antd';
import {
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
} from '@ant-design/icons';
import type { Dayjs } from 'dayjs';
import type { CalendarTask, Holiday } from '@/types/api';
import { PRIORITY_BG, PRIORITY_DOT } from '@/lib/calendar-priority';
import {
  HolidayHoverTip,
} from '@/components/business/HolidayHoverTip';
import { getHolidayTypeLabel } from '@/lib/holiday-countries';
import { TaskCountdown } from '@/components/business/TaskCountdown';
import { useNow } from '@/hooks/use-now';
import dayjs from 'dayjs';

interface CalendarDayPanelProps {
  selectedDate: Dayjs;
  tasks: CalendarTask[];
  holidays: Holiday[];
  activeCountryName: string | null;
  loading: boolean;
  onAdd: () => void;
  onEdit: (task: CalendarTask) => void;
  onToggleStatus: (task: CalendarTask) => void;
  onDelete: (id: string) => void;
}

export function CalendarDayPanel({
  selectedDate,
  tasks,
  holidays,
  activeCountryName,
  loading,
  onAdd,
  onEdit,
  onToggleStatus,
  onDelete,
}: CalendarDayPanelProps): ReactElement {
  const nowMs = useNow(1000);
  const pendingCount = tasks.filter((item) => item.status === 'pending').length;

  const confirmDelete = (task: CalendarTask): void => {
    Modal.confirm({
      title: '确认删除任务？',
      content: `将删除「${task.title}」，此操作不可恢复。`,
      okText: '删除',
      cancelText: '取消',
      okButtonProps: { danger: true },
      onOk: () => onDelete(task.id),
    });
  };

  return (
    <div className="flex h-full min-h-[320px] flex-col rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-4 py-3">
        <div>
          <Typography.Title level={5} className="!mb-1">
            {selectedDate.format('M月D日')}
            <span className="ml-2 text-sm font-normal text-slate-400">
              {selectedDate.format('dddd')}
            </span>
          </Typography.Title>
          <Typography.Text type="secondary" className="text-xs">
            {tasks.length === 0
              ? '暂无任务'
              : `${pendingCount} 个待完成 / 共 ${tasks.length} 个`}
          </Typography.Text>
        </div>
        <Button type="primary" size="small" icon={<PlusOutlined />} onClick={onAdd}>
          添加任务
        </Button>
      </div>

      <div className="flex-1 overflow-auto p-3">
        {holidays.length > 0 ? (
          <div className="mb-3 rounded-lg bg-rose-50 px-3 py-2">
            <div className="mb-1 text-xs text-rose-400">
              节日{activeCountryName ? ` · ${activeCountryName}` : ''}
            </div>
            <ul className="m-0 list-none space-y-1 p-0">
              {holidays.map((item) => (
                <li key={item.id}>
                  <HolidayHoverTip holidays={[item]} countryCode={item.country}>
                    <span className="cursor-default text-sm text-rose-700 hover:underline hover:decoration-rose-300">
                      {item.name}
                      <span className="ml-1 text-xs text-rose-400">
                        {getHolidayTypeLabel(item.type)}
                      </span>
                    </span>
                  </HolidayHoverTip>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {tasks.length === 0 && !loading ? (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description="点击上方按钮添加任务"
            className={holidays.length > 0 ? 'mt-4' : 'mt-10'}
          />
        ) : (
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {tasks.map((task) => (
              <li
                key={task.id}
                className="rounded-lg border border-slate-100 px-3 py-2.5 transition-shadow hover:shadow-sm"
                style={{ backgroundColor: PRIORITY_BG[task.priority] }}
              >
                <div className="flex items-start gap-2">
                  <Checkbox
                    checked={task.status === 'done'}
                    className="mt-0.5"
                    onChange={() => onToggleStatus(task)}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span
                        className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: PRIORITY_DOT[task.priority] }}
                        title={task.priority.toUpperCase()}
                        aria-label={task.priority.toUpperCase()}
                      />
                      <span
                        className={`truncate text-sm font-medium text-slate-800 ${
                          task.status === 'done' ? 'line-through opacity-60' : ''
                        }`}
                      >
                        {task.title}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-slate-500">
                      截止 {dayjs(task.dueAt).format('HH:mm')}
                      {task.status === 'pending' ? (
                        <TaskCountdown dueAt={task.dueAt} nowMs={nowMs} />
                      ) : null}
                      {task.remark ? ` · ${task.remark}` : ''}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center">
                    <Button
                      type="text"
                      size="small"
                      icon={<EditOutlined />}
                      onClick={() => onEdit(task)}
                    />
                    <Button
                      type="text"
                      danger
                      size="small"
                      icon={<DeleteOutlined />}
                      onClick={() => confirmDelete(task)}
                    />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
