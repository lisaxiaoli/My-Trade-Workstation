import apiClient from '@/lib/api-client';
import type { FobLocalCostSearchResult, SearchFobLocalCostDto } from '@/types/api';

export const fobCalculatorApi = {
  searchLocalCosts(data: SearchFobLocalCostDto): Promise<FobLocalCostSearchResult> {
    return apiClient
      .post<FobLocalCostSearchResult>('/fob-local-costs/search', data, { timeout: 120000 })
      .then((res) => res.data);
  },
};
