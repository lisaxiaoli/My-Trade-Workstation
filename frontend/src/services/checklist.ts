import apiClient from '@/lib/api-client';
import type {
  Checklist,
  ChecklistQuery,
  CreateChecklistDto,
  DeleteModuleDto,
  UpdateChecklistModuleDto,
} from '@/types/api';

export const checklistApi = {
  list(params?: ChecklistQuery): Promise<Checklist[]> {
    return apiClient
      .get<Checklist[]>('/checklists', { params })
      .then((res) => res.data);
  },

  create(data: CreateChecklistDto): Promise<Checklist[]> {
    return apiClient
      .post<Checklist[]>('/checklists', data)
      .then((res) => res.data);
  },

  updateModule(data: UpdateChecklistModuleDto): Promise<Checklist[]> {
    return apiClient
      .put<Checklist[]>('/checklists/modules', data)
      .then((res) => res.data);
  },

  remove(id: string): Promise<void> {
    return apiClient.delete(`/checklists/${id}`).then(() => undefined);
  },

  removeModule(data: DeleteModuleDto): Promise<{ deletedCount: number }> {
    return apiClient
      .delete<{ deletedCount: number }>('/checklists/modules', { data })
      .then((res) => res.data);
  },

  removeCheckPoint(id: string, index: number): Promise<Checklist | null> {
    return apiClient
      .delete<Checklist | null>(`/checklists/${id}/check-points/${index}`)
      .then((res) => res.data);
  },

  toggleCheckPointImportant(id: string, index: number): Promise<Checklist> {
    return apiClient
      .patch<Checklist>(`/checklists/${id}/check-points/${index}/important`)
      .then((res) => res.data);
  },
};
