import type { ReactElement } from 'react';
import { Button, Checkbox, Empty, Modal } from 'antd';
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import type { Dayjs } from 'dayjs';
import dayjs from 'dayjs';
import type { CalendarTask, Holiday } from '@/types/api';
import { PRIORITY_DOT } from '@/lib/calendar-priority';
import { HolidayHoverTip } from '@/components/business/HolidayHoverTip';
import { getHolidayTypeLabel } from '@/lib/holiday-countries';
import { TaskCountdown } from '@/components/business/TaskCountdown';
import { useNow } from '@/hooks/use-now';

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
      className: 'calendar-apple-modal',
      title: '确认删除任务？',
      content: `将删除「${task.title}」，此操作不可恢复。`,
      okText: '删除',
      cancelText: '取消',
      okButtonProps: { danger: true },
      onOk: () => onDelete(task.id),
    });
  };

  return (
    <div className="flex h-full min-h-[320px] flex-col">
      <div className="flex items-start justify-between gap-3 px-4 py-3">
        <div className="min-w-0">
          <div className="text-[15px] font-medium leading-5 text-[#1d1d1f]">
            {selectedDate.format('M月D日')}
            <span className="ml-2 text-[11px] font-normal text-[#86868b]">
              {selectedDate.format('dddd')}
            </span>
          </div>
          <div className="mt-1 text-[11px] font-normal text-[#86868b]">
            {tasks.length === 0
              ? '暂无任务'
              : `${pendingCount} 个待完成 / 共 ${tasks.length} 个`}
          </div>
        </div>
        <Button
          size="small"
          className="calendar-apple-btn shrink-0"
          icon={<PlusOutlined />}
          onClick={onAdd}
        >
          添加任务
        </Button>
      </div>

      <div className="min-h-0 flex-1 overflow-auto px-3 pb-3">
        {holidays.length > 0 ? (
          <div className="mb-2 rounded-lg bg-[var(--fill)] px-3 py-[10px]">
            <div className="mb-1 text-[11px] font-medium text-[#86868b]">
              节日{activeCountryName ? ` · ${activeCountryName}` : ''}
            </div>
            <ul className="m-0 list-none space-y-1 p-0">
              {holidays.map((item) => (
                <li key={item.id}>
                  <HolidayHoverTip holidays={[item]} countryCode={item.country}>
                    <span className="cursor-default text-[13px] font-medium text-[#1d1d1f]">
                      {item.name}
                      <span className="ml-1.5 text-[11px] font-normal text-[#86868b]">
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
              <li key={task.id} className="calendar-task-card rounded-lg px-3 py-[10px]">
                <div className="flex items-start gap-2">
                  <Checkbox
                    checked={task.status === 'done'}
                    className="mt-0.5"
                    onChange={() => onToggleStatus(task)}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="inline-block h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: PRIORITY_DOT[task.priority] }}
                        title={task.priority.toUpperCase()}
                        aria-label={task.priority.toUpperCase()}
                      />
                      <span
                        className={`truncate text-[13px] font-medium text-[#1d1d1f] ${
                          task.status === 'done' ? 'text-[#86868b] line-through' : ''
                        }`}
                      >
                        {task.title}
                      </span>
                    </div>
                    <div className="mt-1 pl-[14px] text-[11px] font-normal leading-4 text-[#86868b]">
                      截止 {dayjs(task.dueAt).format('HH:mm')}
                      {task.status === 'pending' ? (
                        <TaskCountdown dueAt={task.dueAt} nowMs={nowMs} />
                      ) : null}
                    </div>
                    {task.remark ? (
                      <div className="mt-0.5 pl-[14px] text-[11px] font-normal leading-4 text-[#86868b]">
                        {task.remark}
                      </div>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 items-center">
                    <Button
                      type="text"
                      size="small"
                      className="calendar-icon-btn"
                      icon={<EditOutlined />}
                      onClick={() => onEdit(task)}
                    />
                    <Button
                      type="text"
                      danger
                      size="small"
                      className="calendar-icon-btn"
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
