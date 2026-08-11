import type { ReactElement } from 'react';
import { Calendar, Select } from 'antd';
import type { Dayjs } from 'dayjs';
import type { CalendarTask } from '@/types/api';
import { PRIORITY_BG, PRIORITY_COLOR } from '@/lib/calendar-priority';
import type { HolidayLabel } from '@/hooks/use-calendar-holiday';
import { HolidayHoverTip } from '@/components/business/HolidayHoverTip';

interface CalendarMonthViewProps {
  value: Dayjs;
  panelMonth: Dayjs;
  tasksByDate: Record<string, CalendarTask[]>;
  getHolidayLabel: (dateKey: string) => HolidayLabel | null;
  activeCountry: string | null;
  onSelect: (date: Dayjs) => void;
  onPanelChange: (date: Dayjs) => void;
}

const MAX_TASK_ROWS = 4;
const YEAR_RANGE = 10;

const MONTH_OPTIONS = Array.from({ length: 12 }, (_, index) => ({
  value: index,
  label: `${index + 1}月`,
}));

export function CalendarMonthView({
  value,
  panelMonth,
  tasksByDate,
  getHolidayLabel,
  activeCountry,
  onSelect,
  onPanelChange,
}: CalendarMonthViewProps): ReactElement {
  return (
    <Calendar
      fullscreen
      value={value}
      onSelect={(date) => onSelect(date)}
      onPanelChange={(date) => {
        onPanelChange(date);
      }}
      headerRender={({ value: headerValue, onChange }) => {
        const currentYear = headerValue.year();
        const yearOptions = Array.from({ length: YEAR_RANGE * 2 + 1 }, (_, index) => {
          const year = currentYear - YEAR_RANGE + index;
          return { value: year, label: `${year}年` };
        });

        return (
          <div className="mb-3 flex items-center justify-center gap-1 px-1">
            <button
              type="button"
              aria-label="上个月"
              className="flex h-8 w-8 items-center justify-center rounded-md text-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              onClick={() => onChange(headerValue.subtract(1, 'month'))}
            >
              &lt;
            </button>

            <Select
              value={currentYear}
              options={yearOptions}
              onChange={(year: number) => onChange(headerValue.year(year))}
              variant="borderless"
              popupMatchSelectWidth={false}
              className="calendar-header-select min-w-[5.5rem]"
              classNames={{ popup: { root: 'min-w-[6rem]' } }}
            />

            <Select
              value={headerValue.month()}
              options={MONTH_OPTIONS}
              onChange={(month: number) => onChange(headerValue.month(month))}
              variant="borderless"
              popupMatchSelectWidth={false}
              className="calendar-header-select min-w-[4rem]"
              classNames={{ popup: { root: 'min-w-[5rem]' } }}
            />

            <button
              type="button"
              aria-label="下个月"
              className="flex h-8 w-8 items-center justify-center rounded-md text-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              onClick={() => onChange(headerValue.add(1, 'month'))}
            >
              &gt;
            </button>
          </div>
        );
      }}
      cellRender={(current, info) => {
        if (info.type !== 'date') {
          return info.originNode;
        }

        const key = current.format('YYYY-MM-DD');
        const tasks = tasksByDate[key] ?? [];
        const holidayLabel = getHolidayLabel(key);
        if (tasks.length === 0 && !holidayLabel) {
          return null;
        }

        const isOutsideMonth = current.month() !== panelMonth.month();

        return (
          <div className={`${isOutsideMonth ? 'opacity-50' : ''}`}>
            {holidayLabel ? (
              <HolidayHoverTip
                holidays={holidayLabel.holidays}
                countryCode={activeCountry}
                className="mb-1 block max-w-full"
              >
                <div className="calendar-holiday-label truncate px-0.5 text-[11px] leading-4 text-rose-500/90">
                  {holidayLabel.text}
                </div>
              </HolidayHoverTip>
            ) : null}
            {tasks.length > 0 ? (
              <ul
                className={`calendar-day-tasks m-0 list-none space-y-0.5 p-0 ${
                  tasks.length > MAX_TASK_ROWS ? 'calendar-day-tasks--scroll' : ''
                }`}
                onWheel={(event) => {
                  event.stopPropagation();
                }}
              >
                {tasks.map((task) => (
                  <li
                    key={task.id}
                    className="truncate rounded px-1 text-[11px] leading-5"
                    style={{
                      color: PRIORITY_COLOR[task.priority],
                      backgroundColor: PRIORITY_BG[task.priority],
                      textDecoration: task.status === 'done' ? 'line-through' : undefined,
                      opacity: task.status === 'done' ? 0.6 : 1,
                    }}
                    title={`${task.priority.toUpperCase()} ${task.title}`}
                  >
                    {task.title}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        );
      }}
    />
  );
}
