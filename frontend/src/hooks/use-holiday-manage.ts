import { useCallback, useEffect, useMemo, useState } from 'react';
import { message } from 'antd';
import {
  EU_COUNTRY_CODES,
  getCountryName,
  HOLIDAY_COUNTRY_CATALOG,
  HOLIDAY_MAX_COUNTRIES,
  type HolidayCountryItem,
  type HolidayRegionFilter,
} from '@/lib/holiday-countries';
import { holidayApi } from '@/services/holiday';
import type { SyncHolidayResult } from '@/types/api';

interface UseHolidayManageResult {
  loading: boolean;
  saving: boolean;
  syncing: boolean;
  search: string;
  setSearch: (value: string) => void;
  regionFilter: HolidayRegionFilter;
  setRegionFilter: (value: HolidayRegionFilter) => void;
  selectedCodes: string[];
  dirty: boolean;
  groupedCountries: Array<{
    region: HolidayCountryItem['region'];
    title: string;
    items: HolidayCountryItem[];
  }>;
  toggleCountry: (code: string) => void;
  clearSelection: () => void;
  save: () => Promise<boolean>;
  syncCurrentYear: () => Promise<boolean>;
}

const REGION_TITLE: Record<HolidayCountryItem['region'], string> = {
  asia: '亚洲',
  north_america: '北美',
  europe: '欧洲',
};

function filterByRegion(
  item: HolidayCountryItem,
  regionFilter: HolidayRegionFilter,
): boolean {
  if (regionFilter === 'all') {
    return true;
  }
  if (regionFilter === 'trade') {
    return item.tradePopular;
  }
  if (regionFilter === 'asia') {
    return item.region === 'asia';
  }
  return EU_COUNTRY_CODES.has(item.code);
}

function filterBySearch(item: HolidayCountryItem, search: string): boolean {
  const keyword = search.trim().toLowerCase();
  if (!keyword) {
    return true;
  }
  return (
    item.code.toLowerCase().includes(keyword) ||
    item.name.toLowerCase().includes(keyword)
  );
}

function formatSyncResults(results: SyncHolidayResult[]): string {
  if (results.length === 0) {
    return '';
  }
  return results
    .map((item) => `${getCountryName(item.country)} ${item.upserted} 条`)
    .join('；');
}

export function useHolidayManage(): UseHolidayManageResult {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [search, setSearch] = useState('');
  const [regionFilter, setRegionFilter] = useState<HolidayRegionFilter>('trade');
  const [selectedCodes, setSelectedCodes] = useState<string[]>([]);
  const [savedCodes, setSavedCodes] = useState<string[]>([]);

  const loadPreference = useCallback(async (): Promise<void> => {
    setLoading(true);
    try {
      const data = await holidayApi.getPreference();
      setSelectedCodes(data.countries);
      setSavedCodes(data.countries);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : '加载节日偏好失败';
      message.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPreference();
  }, [loadPreference]);

  const dirty = useMemo((): boolean => {
    if (selectedCodes.length !== savedCodes.length) {
      return true;
    }
    const sortedSelected = [...selectedCodes].sort();
    const sortedSaved = [...savedCodes].sort();
    return sortedSelected.some((code, index) => code !== sortedSaved[index]);
  }, [selectedCodes, savedCodes]);

  const groupedCountries = useMemo(() => {
    const visible = HOLIDAY_COUNTRY_CATALOG.filter(
      (item) => filterByRegion(item, regionFilter) && filterBySearch(item, search),
    );

    const order: HolidayCountryItem['region'][] = ['asia', 'north_america', 'europe'];
    return order
      .map((region) => ({
        region,
        title: REGION_TITLE[region],
        items: visible.filter((item) => item.region === region),
      }))
      .filter((group) => group.items.length > 0);
  }, [regionFilter, search]);

  const toggleCountry = useCallback((code: string): void => {
    setSelectedCodes((prev) => {
      if (prev.includes(code)) {
        return prev.filter((item) => item !== code);
      }
      if (prev.length >= HOLIDAY_MAX_COUNTRIES) {
        message.warning(`最多选择 ${HOLIDAY_MAX_COUNTRIES} 个国家`);
        return prev;
      }
      return [...prev, code];
    });
  }, []);

  const clearSelection = useCallback((): void => {
    setSelectedCodes([]);
  }, []);

  const save = useCallback(async (): Promise<boolean> => {
    setSaving(true);
    const hideLoading = message.loading('正在保存并同步节日…', 0);
    try {
      const result = await holidayApi.savePreference({
        countries: selectedCodes,
        activeCountry: selectedCodes[0] ?? null,
      });
      setSelectedCodes(result.preference.countries);
      setSavedCodes(result.preference.countries);
      hideLoading();

      if (selectedCodes.length === 0) {
        message.success('已清空节日国家');
        return true;
      }

      const syncDetail = formatSyncResults(result.syncResults);
      if (syncDetail) {
        message.success(
          `已保存 ${result.preference.countries.length} 个国家；已同步：${syncDetail}`,
        );
      } else {
        message.success(
          `已保存 ${result.preference.countries.length} 个国家（国家未变，未重新同步）`,
        );
      }
      return true;
    } catch (error: unknown) {
      hideLoading();
      const msg = error instanceof Error ? error.message : '保存失败';
      message.error(msg);
      return false;
    } finally {
      setSaving(false);
    }
  }, [selectedCodes]);

  const syncCurrentYear = useCallback(async (): Promise<boolean> => {
    if (dirty) {
      message.warning('有未保存更改，请先保存再同步');
      return false;
    }
    if (savedCodes.length === 0) {
      message.warning('请先选择并保存国家');
      return false;
    }

    const year = new Date().getFullYear();
    setSyncing(true);
    const hideLoading = message.loading(`正在同步 ${year} 年节日…`, 0);
    try {
      const results: SyncHolidayResult[] = [];
      for (const country of savedCodes) {
        results.push(await holidayApi.sync({ country, year }));
      }
      hideLoading();
      message.success(`已重新同步 ${year} 年：${formatSyncResults(results)}`);
      return true;
    } catch (error: unknown) {
      hideLoading();
      const msg = error instanceof Error ? error.message : '同步失败';
      message.error(msg);
      return false;
    } finally {
      setSyncing(false);
    }
  }, [dirty, savedCodes]);

  return {
    loading,
    saving,
    syncing,
    search,
    setSearch,
    regionFilter,
    setRegionFilter,
    selectedCodes,
    dirty,
    groupedCountries,
    toggleCountry,
    clearSelection,
    save,
    syncCurrentYear,
  };
}
