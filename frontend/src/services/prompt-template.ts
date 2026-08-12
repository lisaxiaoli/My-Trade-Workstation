import apiClient from '@/lib/api-client';
import type {
  AutoFormatPromptDto,
  CreatePromptTemplateDto,
  ExtractedPromptTemplate,
  PromptTemplate,
  PromptTemplateQuery,
  UpdatePromptTemplateDto,
} from '@/types/api';

export const promptTemplateApi = {
  list(params?: PromptTemplateQuery): Promise<PromptTemplate[]> {
    return apiClient
      .get<PromptTemplate[]>('/prompt-templates', { params })
      .then((res) => res.data);
  },

  getById(id: string): Promise<PromptTemplate> {
    return apiClient
      .get<PromptTemplate>(`/prompt-templates/${id}`)
      .then((res) => res.data);
  },

  create(data: CreatePromptTemplateDto): Promise<PromptTemplate> {
    return apiClient
      .post<PromptTemplate>('/prompt-templates', data)
      .then((res) => res.data);
  },

  update(id: string, data: UpdatePromptTemplateDto): Promise<PromptTemplate> {
    return apiClient
      .put<PromptTemplate>(`/prompt-templates/${id}`, data)
      .then((res) => res.data);
  },

  remove(id: string): Promise<void> {
    return apiClient.delete(`/prompt-templates/${id}`).then(() => undefined);
  },

  extractFromImage(file: File): Promise<ExtractedPromptTemplate> {
    const formData = new FormData();
    formData.append('file', file);
    return apiClient
      .post<ExtractedPromptTemplate>('/prompt-templates/extract-from-image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 120000,
      })
      .then((res) => res.data);
  },

  autoFormat(data: AutoFormatPromptDto): Promise<ExtractedPromptTemplate> {
    return apiClient
      .post<ExtractedPromptTemplate>('/prompt-templates/auto-format', data, {
        timeout: 120000,
      })
      .then((res) => res.data);
  },
};
