import axios, { type AxiosInstance, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';

/** 后端统一成功响应 */
export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  message?: string;
}

/** 后端统一失败响应 */
export interface ApiErrorResponse {
  success: false;
  message: string;
  error: string;
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

const apiClient: AxiosInstance = axios.create({
  baseURL: '/api',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig): InternalAxiosRequestConfig => config,
  (error: unknown): Promise<never> => Promise.reject(error),
);

apiClient.interceptors.response.use(
  <T>(response: AxiosResponse<ApiResponse<T> | T>): AxiosResponse<T> => {
    const payload = response.data;

    if (
      payload !== null &&
      typeof payload === 'object' &&
      'success' in payload
    ) {
      const apiPayload = payload as ApiResponse<T>;

      if (apiPayload.success) {
        return {
          ...response,
          data: apiPayload.data,
        };
      }

      return Promise.reject(new Error(apiPayload.message || '请求失败')) as never;
    }

    return response as AxiosResponse<T>;
  },
  (error: unknown): Promise<never> => {
    if (axios.isAxiosError(error)) {
      const responseData = error.response?.data as ApiErrorResponse | undefined;
      if (responseData?.message) {
        return Promise.reject(new Error(responseData.message));
      }
    }
    return Promise.reject(error);
  },
);

export default apiClient;
