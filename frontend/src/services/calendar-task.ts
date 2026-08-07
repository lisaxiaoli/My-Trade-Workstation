import apiClient from '@/lib/api-client';
import type {
  CalendarTask,
  CalendarTaskQuery,
  CreateCalendarTaskDto,
  UpdateCalendarTaskDto,
} from '@/types/api';

export const calendarTaskApi = {
  list(params: CalendarTaskQuery): Promise<CalendarTask[]> {
    return apiClient
      .get<CalendarTask[]>('/calendar-tasks', { params })
      .then((res) => res.data);
  },

  create(data: CreateCalendarTaskDto): Promise<CalendarTask> {
    return apiClient
      .post<CalendarTask>('/calendar-tasks', data)
      .then((res) => res.data);
  },

  update(id: string, data: UpdateCalendarTaskDto): Promise<CalendarTask> {
    return apiClient
      .put<CalendarTask>(`/calendar-tasks/${id}`, data)
      .then((res) => res.data);
  },

  remove(id: string): Promise<void> {
    return apiClient.delete(`/calendar-tasks/${id}`).then(() => undefined);
  },
};
