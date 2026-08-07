import { useCallback, useEffect, useMemo, useState } from 'react';
import { message } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { calendarTaskApi } from '@/services/calendar-task';
import type {
  CalendarTask,
  CreateCalendarTaskDto,
  UpdateCalendarTaskDto,
} from '@/types/api';
import type { CalendarPriorityFilter } from '@/lib/calendar-priority';
import { sortCalendarTasks } from '@/lib/calendar-priority';
import type { PriorityCount } from '@/components/business/CalendarPriorityFilter';

function toDateKey(value: string | Dayjs): string {
  if (typeof value === 'string') {
    return value.slice(0, 10);
  }
  return value.format('YYYY-MM-DD');
}

interface UseCalendarTaskResult {
  loading: boolean;
  saving: boolean;
  panelMonth: Dayjs;
  setPanelMonth: (month: Dayjs) => void;
  selectedDate: Dayjs;
  setSelectedDate: (date: Dayjs) => void;
  priorityFilter: CalendarPriorityFilter;
  setPriorityFilter: (filter: CalendarPriorityFilter) => void;
  priorityCounts: PriorityCount;
  tasksByDate: Record<string, CalendarTask[]>;
  selectedTasks: CalendarTask[];
  formOpen: boolean;
  editingTask: CalendarTask | null;
  openCreateForm: () => void;
  openEditForm: (task: CalendarTask) => void;
  closeForm: () => void;
  createTask: (dto: CreateCalendarTaskDto) => Promise<boolean>;
  updateTask: (id: string, dto: UpdateCalendarTaskDto) => Promise<boolean>;
  toggleTaskStatus: (task: CalendarTask) => Promise<boolean>;
  deleteTask: (id: string) => Promise<boolean>;
  refresh: () => Promise<void>;
}

export function useCalendarTask(): UseCalendarTaskResult {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [panelMonth, setPanelMonth] = useState<Dayjs>(() => dayjs());
  const [selectedDate, setSelectedDate] = useState<Dayjs>(() => dayjs());
  const [list, setList] = useState<CalendarTask[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<CalendarTask | null>(null);
  const [priorityFilter, setPriorityFilter] = useState<CalendarPriorityFilter>('all');

  const fetchTasks = useCallback(async (): Promise<void> => {
    setLoading(true);
    try {
      // 覆盖月历面板可能显示的前后月格子
      const start = panelMonth.startOf('month').subtract(7, 'day').format('YYYY-MM-DD');
      const end = panelMonth.endOf('month').add(7, 'day').format('YYYY-MM-DD');
      const data = await calendarTaskApi.list({ start, end });
      setList(data);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : '加载日历任务失败';
      message.error(msg);
    } finally {
      setLoading(false);
    }
  }, [panelMonth]);

  useEffect(() => {
    void fetchTasks();
  }, [fetchTasks]);

  /** 当前面板月份内的任务（用于计数，不含相邻月溢出格） */
  const monthTasks = useMemo((): CalendarTask[] => {
    const monthStart = panelMonth.startOf('month').format('YYYY-MM-DD');
    const monthEnd = panelMonth.endOf('month').format('YYYY-MM-DD');
    return list.filter((task) => {
      const key = toDateKey(task.taskDate);
      return key >= monthStart && key <= monthEnd;
    });
  }, [list, panelMonth]);

  const priorityCounts = useMemo((): PriorityCount => {
    const counts: PriorityCount = { all: monthTasks.length, p0: 0, p1: 0, p2: 0, p3: 0 };
    for (const task of monthTasks) {
      counts[task.priority] += 1;
    }
    return counts;
  }, [monthTasks]);

  const filteredList = useMemo((): CalendarTask[] => {
    if (priorityFilter === 'all') {
      return list;
    }
    return list.filter((task) => task.priority === priorityFilter);
  }, [list, priorityFilter]);

  const tasksByDate = useMemo((): Record<string, CalendarTask[]> => {
    const map: Record<string, CalendarTask[]> = {};
    for (const task of filteredList) {
      const key = toDateKey(task.taskDate);
      if (!map[key]) {
        map[key] = [];
      }
      map[key].push(task);
    }
    for (const key of Object.keys(map)) {
      map[key] = sortCalendarTasks(map[key]);
    }
    return map;
  }, [filteredList]);

  const selectedTasks = useMemo((): CalendarTask[] => {
    return tasksByDate[toDateKey(selectedDate)] ?? [];
  }, [tasksByDate, selectedDate]);

  const openCreateForm = useCallback((): void => {
    setEditingTask(null);
    setFormOpen(true);
  }, []);

  const openEditForm = useCallback((task: CalendarTask): void => {
    setEditingTask(task);
    setFormOpen(true);
  }, []);

  const closeForm = useCallback((): void => {
    setFormOpen(false);
    setEditingTask(null);
  }, []);

  const createTask = useCallback(
    async (dto: CreateCalendarTaskDto): Promise<boolean> => {
      setSaving(true);
      try {
        await calendarTaskApi.create(dto);
        message.success('任务已创建');
        setFormOpen(false);
        setEditingTask(null);

        const nextDate = dayjs(dto.taskDate.slice(0, 10));
        setSelectedDate(nextDate);
        if (!nextDate.isSame(panelMonth, 'month')) {
          setPanelMonth(nextDate);
        } else {
          await fetchTasks();
        }
        return true;
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : '创建失败';
        message.error(msg);
        return false;
      } finally {
        setSaving(false);
      }
    },
    [fetchTasks, panelMonth],
  );

  const updateTask = useCallback(
    async (id: string, dto: UpdateCalendarTaskDto): Promise<boolean> => {
      setSaving(true);
      try {
        await calendarTaskApi.update(id, dto);
        message.success('任务已更新');
        setFormOpen(false);
        setEditingTask(null);

        if (dto.taskDate) {
          const nextDate = dayjs(dto.taskDate.slice(0, 10));
          setSelectedDate(nextDate);
          if (!nextDate.isSame(panelMonth, 'month')) {
            setPanelMonth(nextDate);
          } else {
            await fetchTasks();
          }
        } else {
          await fetchTasks();
        }
        return true;
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : '更新失败';
        message.error(msg);
        return false;
      } finally {
        setSaving(false);
      }
    },
    [fetchTasks, panelMonth],
  );

  const toggleTaskStatus = useCallback(
    async (task: CalendarTask): Promise<boolean> => {
      const nextStatus = task.status === 'done' ? 'pending' : 'done';
      try {
        await calendarTaskApi.update(task.id, { status: nextStatus });
        await fetchTasks();
        return true;
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : '更新状态失败';
        message.error(msg);
        return false;
      }
    },
    [fetchTasks],
  );

  const deleteTask = useCallback(
    async (id: string): Promise<boolean> => {
      try {
        await calendarTaskApi.remove(id);
        message.success('任务已删除');
        await fetchTasks();
        return true;
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : '删除失败';
        message.error(msg);
        return false;
      }
    },
    [fetchTasks],
  );

  return {
    loading,
    saving,
    panelMonth,
    setPanelMonth,
    selectedDate,
    setSelectedDate,
    priorityFilter,
    setPriorityFilter,
    priorityCounts,
    tasksByDate,
    selectedTasks,
    formOpen,
    editingTask,
    openCreateForm,
    openEditForm,
    closeForm,
    createTask,
    updateTask,
    toggleTaskStatus,
    deleteTask,
    refresh: fetchTasks,
  };
}
