import type { ReactElement } from 'react';
import type { CalendarTaskPriority } from '@/types/api';
import {
  PRIORITY_DOT,
  PRIORITY_OPTIONS,
  type CalendarPriorityFilter,
} from '@/lib/calendar-priority';

interface PriorityCount {
  all: number;
  p0: number;
  p1: number;
  p2: number;
  p3: number;
}

interface CalendarPriorityFilterProps {
  value: CalendarPriorityFilter;
  counts: PriorityCount;
  onChange: (value: CalendarPriorityFilter) => void;
}

interface FilterItem {
  key: CalendarPriorityFilter;
  label: string;
  count: number;
  dotColor?: string;
}

export function CalendarPriorityFilterPanel({
  value,
  counts,
  onChange,
}: CalendarPriorityFilterProps): ReactElement {
  const items: FilterItem[] = [
    { key: 'all', label: '全部任务', count: counts.all },
    ...PRIORITY_OPTIONS.map((option) => ({
      key: option.value as CalendarPriorityFilter,
      label: option.label,
      count: counts[option.value],
      dotColor: PRIORITY_DOT[option.value],
    })),
  ];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
      <div className="mb-2 px-1 text-xs font-medium uppercase tracking-wide text-slate-400">
        优先级筛选
      </div>
      <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
        {items.map((item) => {
          const active = value === item.key;
          return (
            <li key={item.key}>
              <button
                type="button"
                onClick={() => onChange(item.key)}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                  active
                    ? 'bg-slate-100 font-medium text-slate-900'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                {item.dotColor ? (
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: item.dotColor }}
                  />
                ) : (
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full border border-slate-300 bg-white" />
                )}
                <span className="flex-1 truncate">{item.label}</span>
                <span
                  className={`min-w-[1.5rem] text-right text-xs tabular-nums ${
                    active ? 'text-slate-700' : 'text-slate-400'
                  }`}
                >
                  {item.count}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export type { PriorityCount };
