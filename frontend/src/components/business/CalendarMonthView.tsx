import type { ReactElement } from 'react';
import { Calendar, Select } from 'antd';
import type { Dayjs } from 'dayjs';
import type { CalendarTask } from '@/types/api';
import { PRIORITY_DOT } from '@/lib/calendar-priority';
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

function ChevronIcon({ direction }: { direction: 'left' | 'right' }): ReactElement {
  const d = direction === 'left' ? 'M10 3.5 5.5 8 10 12.5' : 'M6 3.5 10.5 8 6 12.5';
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d={d}
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function HolidayGlyph(): ReactElement {
  return (
    <svg width="8" height="8" viewBox="0 0 8 8" fill="none" aria-hidden="true">
      <circle cx="4" cy="4" r="3" fill="currentColor" />
    </svg>
  );
}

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
          <div className="mb-2 flex items-center gap-0.5 px-1">
            <button
              type="button"
              aria-label="上个月"
              className="calendar-nav-btn"
              onClick={() => onChange(headerValue.subtract(1, 'month'))}
            >
              <ChevronIcon direction="left" />
            </button>

            <Select
              value={currentYear}
              options={yearOptions}
              onChange={(year: number) => onChange(headerValue.year(year))}
              variant="borderless"
              popupMatchSelectWidth={false}
              className="calendar-header-select min-w-[5.5rem]"
              classNames={{ popup: { root: 'calendar-apple-popup min-w-[6rem]' } }}
            />

            <Select
              value={headerValue.month()}
              options={MONTH_OPTIONS}
              onChange={(month: number) => onChange(headerValue.month(month))}
              variant="borderless"
              popupMatchSelectWidth={false}
              className="calendar-header-select min-w-[4rem]"
              classNames={{ popup: { root: 'calendar-apple-popup min-w-[5rem]' } }}
            />

            <button
              type="button"
              aria-label="下个月"
              className="calendar-nav-btn"
              onClick={() => onChange(headerValue.add(1, 'month'))}
            >
              <ChevronIcon direction="right" />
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
          <div className={isOutsideMonth ? 'calendar-cell-extra is-outside' : 'calendar-cell-extra'}>
            {holidayLabel ? (
              <HolidayHoverTip
                holidays={holidayLabel.holidays}
                countryCode={activeCountry}
                className="calendar-holiday-mark"
              >
                <span className="inline-flex" aria-label={holidayLabel.fullText}>
                  <HolidayGlyph />
                </span>
              </HolidayHoverTip>
            ) : null}
            {tasks.length > 0 ? (
              <ul
                className={`calendar-day-tasks m-0 list-none p-0 ${
                  tasks.length > MAX_TASK_ROWS ? 'calendar-day-tasks--scroll' : ''
                }`}
                onWheel={(event) => {
                  event.stopPropagation();
                }}
              >
                {tasks.map((task) => (
                  <li
                    key={task.id}
                    className={`calendar-day-task truncate ${task.status === 'done' ? 'is-done' : ''}`}
                    title={`${task.priority.toUpperCase()} ${task.title}`}
                  >
                    <span
                      className="calendar-day-task-bar"
                      style={{ backgroundColor: PRIORITY_DOT[task.priority] }}
                    />
                    <span className="truncate">{task.title}</span>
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
