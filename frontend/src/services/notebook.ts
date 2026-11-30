import apiClient from '@/lib/api-client';
import type {
  CreateNotebookDto,
  EnsureNotebookByTitleDto,
  NotebookAiStructureResult,
  NotebookBacklinkListResult,
  NotebookDetail,
  NotebookGraphResult,
  NotebookHeadingListResult,
  NotebookListResult,
  NotebookQuery,
  UpdateNotebookDto,
} from '@/types/api';

export const notebookApi = {
  list(params?: NotebookQuery): Promise<NotebookListResult> {
    return apiClient
      .get<NotebookListResult>('/notebooks', { params })
      .then((res) => res.data);
  },

  get(id: string): Promise<NotebookDetail> {
    return apiClient.get<NotebookDetail>(`/notebooks/${id}`).then((res) => res.data);
  },

  getBacklinks(id: string): Promise<NotebookBacklinkListResult> {
    return apiClient
      .get<NotebookBacklinkListResult>(`/notebooks/${id}/backlinks`)
      .then((res) => res.data);
  },

  getGraph(): Promise<NotebookGraphResult> {
    return apiClient
      .get<NotebookGraphResult>('/notebooks/graph')
      .then((res) => res.data);
  },

  getHeadings(id: string): Promise<NotebookHeadingListResult> {
    return apiClient
      .get<NotebookHeadingListResult>(`/notebooks/${id}/headings`)
      .then((res) => res.data);
  },

  ensureByTitle(data: EnsureNotebookByTitleDto): Promise<NotebookDetail> {
    return apiClient
      .post<NotebookDetail>('/notebooks/ensure-by-title', data)
      .then((res) => res.data);
  },

  /** 豆包智能排版：纯文本 → Markdown */
  aiStructure(text: string): Promise<NotebookAiStructureResult> {
    return apiClient
      .post<NotebookAiStructureResult>('/notebooks/ai-structure', { text })
      .then((res) => res.data);
  },

  create(data: CreateNotebookDto): Promise<NotebookDetail> {
    return apiClient.post<NotebookDetail>('/notebooks', data).then((res) => res.data);
  },

  update(id: string, data: UpdateNotebookDto): Promise<NotebookDetail> {
    return apiClient
      .put<NotebookDetail>(`/notebooks/${id}`, data)
      .then((res) => res.data);
  },

  remove(id: string): Promise<void> {
    return apiClient.delete(`/notebooks/${id}`).then(() => undefined);
  },
};
