import apiClient from '@/lib/api-client';
import type {
  CreateNotebookFolderDto,
  NotebookFolder,
  UpdateNotebookFolderDto,
} from '@/types/api';

export const notebookFolderApi = {
  list(): Promise<NotebookFolder[]> {
    return apiClient.get<NotebookFolder[]>('/notebook-folders').then((res) => res.data);
  },

  create(data: CreateNotebookFolderDto): Promise<NotebookFolder> {
    return apiClient
      .post<NotebookFolder>('/notebook-folders', data)
      .then((res) => res.data);
  },

  update(id: string, data: UpdateNotebookFolderDto): Promise<NotebookFolder> {
    return apiClient
      .put<NotebookFolder>(`/notebook-folders/${id}`, data)
      .then((res) => res.data);
  },

  remove(id: string): Promise<void> {
    return apiClient.delete(`/notebook-folders/${id}`).then(() => undefined);
  },
};
