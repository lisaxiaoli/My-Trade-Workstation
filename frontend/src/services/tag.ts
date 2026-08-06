import apiClient from '@/lib/api-client';
import type { CreateTagDto, Tag } from '@/types/api';

export const tagApi = {
  list(type?: string): Promise<Tag[]> {
    return apiClient
      .get<Tag[]>('/tags', { params: type ? { type } : undefined })
      .then((res) => res.data);
  },

  create(data: CreateTagDto): Promise<Tag> {
    return apiClient.post<Tag>('/tags', data).then((res) => res.data);
  },
};
