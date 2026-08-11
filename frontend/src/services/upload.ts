import apiClient from '@/lib/api-client';
import type { UploadImageResult } from '@/types/api';

export const uploadApi = {
  uploadImage(file: File): Promise<UploadImageResult> {
    const formData = new FormData();
    formData.append('file', file);
    return apiClient
      .post<UploadImageResult>('/uploads', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((res) => res.data);
  },
};
