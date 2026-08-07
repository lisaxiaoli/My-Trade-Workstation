import type { CalendarTaskPriority } from '@/types/api';

export const PRIORITY_OPTIONS: Array<{
  value: CalendarTaskPriority;
  label: string;
}> = [
  { value: 'p0', label: 'P0 紧急' },
  { value: 'p1', label: 'P1 高' },
  { value: 'p2', label: 'P2 中' },
  { value: 'p3', label: 'P3 低' },
];

export const PRIORITY_COLOR: Record<CalendarTaskPriority, string> = {
  p0: '#b91c1c', // 深红
  p1: '#92400e', // 深棕
  p2: '#1d4ed8', // 深蓝
  p3: '#64748b', // 灰
};

export const PRIORITY_BG: Record<CalendarTaskPriority, string> = {
  p0: '#fee2e2', // 浅红
  p1: '#fef9c3', // 浅黄
  p2: '#dbeafe', // 浅蓝
  p3: '#f1f5f9', // 浅灰
};

/** 侧边栏筛选圆点颜色 */
export const PRIORITY_DOT: Record<CalendarTaskPriority, string> = {
  p0: '#ef4444', // 红
  p1: '#eab308', // 黄
  p2: '#06b6d4', // 青
  p3: '#94a3b8', // 灰
};

export type CalendarPriorityFilter = 'all' | CalendarTaskPriority;

const PRIORITY_RANK: Record<CalendarTaskPriority, number> = {
  p0: 0,
  p1: 1,
  p2: 2,
  p3: 3,
};

/** P0→P3，同优先级按截止时间升序 */
export function sortCalendarTasks<T extends { priority: CalendarTaskPriority; dueAt: string }>(
  tasks: T[],
): T[] {
  return [...tasks].sort((a, b) => {
    const byPriority = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
    if (byPriority !== 0) {
      return byPriority;
    }
    return new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime();
  });
}
