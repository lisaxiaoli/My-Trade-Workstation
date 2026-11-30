import type { ReactElement } from 'react';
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
  collapsed: boolean;
  onToggleCollapsed: () => void;
  onChange: (value: CalendarPriorityFilter) => void;
}

interface FilterItem {
  key: CalendarPriorityFilter;
  label: string;
  count: number;
  dotColor?: string;
}

function SideIcon({ color }: { color: string }): ReactElement {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="shrink-0">
      <circle cx="8" cy="8" r="5.25" stroke={color} strokeWidth="1.5" />
    </svg>
  );
}

function CollapseIcon({ collapsed }: { collapsed: boolean }): ReactElement {
  const d = collapsed ? 'M6 3.5 10.5 8 6 12.5' : 'M10 3.5 5.5 8 10 12.5';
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

export function CalendarPriorityFilterPanel({
  value,
  counts,
  collapsed,
  onToggleCollapsed,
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
    <div className="flex h-full flex-col">
      <div className={`mb-1.5 flex items-center ${collapsed ? 'justify-center' : 'justify-between px-1'}`}>
        {collapsed ? null : (
          <div className="px-1.5 text-[11px] font-medium text-[#86868b]">优先级筛选</div>
        )}
        <button
          type="button"
          className="calendar-nav-btn"
          aria-expanded={!collapsed}
          aria-label={collapsed ? '展开优先级筛选' : '收起优先级筛选'}
          title={collapsed ? '展开优先级筛选' : '收起优先级筛选'}
          onClick={onToggleCollapsed}
        >
          <CollapseIcon collapsed={collapsed} />
        </button>
      </div>
      <ul className="m-0 flex list-none flex-col gap-1 p-0">
        {items.map((item) => {
          const active = value === item.key;
          const iconColor = item.dotColor ?? (active ? '#1d1d1f' : '#86868b');
          return (
            <li key={item.key}>
              <button
                type="button"
                title={collapsed ? `${item.label} ${item.count}` : undefined}
                onClick={() => onChange(item.key)}
                className={`calendar-side-item flex h-8 w-full items-center gap-2 text-left text-[13px] ${
                  collapsed ? 'justify-center rounded-xl px-0' : 'rounded-xl px-2.5'
                } ${active ? 'is-active' : ''}`}
              >
                <SideIcon color={iconColor} />
                {collapsed ? null : (
                  <>
                    <span className="min-w-0 flex-1 truncate">{item.label}</span>
                    <span className="min-w-[1.25rem] text-right text-[11px] font-normal text-[#86868b] tabular-nums">
                      {item.count}
                    </span>
                  </>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export type { PriorityCount };
