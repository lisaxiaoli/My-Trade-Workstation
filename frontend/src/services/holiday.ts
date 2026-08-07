import apiClient from '@/lib/api-client';
import type {
  Holiday,
  HolidayPreference,
  HolidayQuery,
  SaveHolidayPreferenceResult,
  SyncHolidayDto,
  SyncHolidayResult,
  UpdateHolidayPreferenceDto,
} from '@/types/api';

export const holidayApi = {
  list(params: HolidayQuery): Promise<Holiday[]> {
    return apiClient.get<Holiday[]>('/holidays', { params }).then((res) => res.data);
  },

  sync(data: SyncHolidayDto = {}): Promise<SyncHolidayResult> {
    return apiClient
      .post<SyncHolidayResult>('/holidays/sync', data)
      .then((res) => res.data);
  },

  getPreference(): Promise<HolidayPreference> {
    return apiClient
      .get<HolidayPreference>('/holidays/preferences')
      .then((res) => res.data);
  },

  savePreference(
    data: UpdateHolidayPreferenceDto,
  ): Promise<SaveHolidayPreferenceResult> {
    return apiClient
      .put<SaveHolidayPreferenceResult>('/holidays/preferences', data)
      .then((res) => res.data);
  },
};
