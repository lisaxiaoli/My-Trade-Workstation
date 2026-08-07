import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { message } from 'antd';
import type { Dayjs } from 'dayjs';
import { getCountryName } from '@/lib/holiday-countries';
import { holidayApi } from '@/services/holiday';
import type { Holiday } from '@/types/api';

function toDateKey(value: string): string {
  return value.slice(0, 10);
}

export interface HolidayLabel {
  text: string;
  fullText: string;
  names: string[];
  holidays: Holiday[];
}

interface UseCalendarHolidayResult {
  holidayLoading: boolean;
  switchingCountry: boolean;
  favoriteCountries: string[];
  activeCountry: string | null;
  holidaysByDate: Record<string, Holiday[]>;
  getHolidayLabel: (dateKey: string) => HolidayLabel | null;
  selectedDayHolidays: Holiday[];
  setActiveCountry: (code: string) => Promise<boolean>;
  refreshHolidays: () => Promise<void>;
}

function buildLabel(holidays: Holiday[]): HolidayLabel | null {
  if (holidays.length === 0) {
    return null;
  }
  const names = holidays.map((item) => item.name);
  const fullText = names.join('、');
  const text =
    names.length === 1 ? names[0] : `${names[0]} 等${names.length}项`;
  return { text, fullText, names, holidays };
}

function yearsCoveredByMonth(month: Dayjs): number[] {
  const startYear = month.startOf('month').subtract(7, 'day').year();
  const endYear = month.endOf('month').add(7, 'day').year();
  if (startYear === endYear) {
    return [startYear];
  }
  return [startYear, endYear];
}

export function useCalendarHoliday(
  panelMonth: Dayjs,
  selectedDate: Dayjs,
): UseCalendarHolidayResult {
  const [holidayLoading, setHolidayLoading] = useState(false);
  const [switchingCountry, setSwitchingCountry] = useState(false);
  const [favoriteCountries, setFavoriteCountries] = useState<string[]>([]);
  const [activeCountry, setActiveCountryState] = useState<string | null>(null);
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const syncedYearKeysRef = useRef(new Set<string>());

  const loadPreference = useCallback(async (): Promise<string | null> => {
    const preference = await holidayApi.getPreference();
    const countries = preference.countries;
    const active =
      preference.activeCountry && countries.includes(preference.activeCountry)
        ? preference.activeCountry
        : (countries[0] ?? null);

    setFavoriteCountries(countries);
    setActiveCountryState(active);
    return active;
  }, []);

  /** 换年或跨年月份首次进入时，补拉该国对应年份数据 */
  const ensureYearsSynced = useCallback(
    async (country: string, month: Dayjs): Promise<void> => {
      for (const year of yearsCoveredByMonth(month)) {
        const key = `${country}:${year}`;
        if (syncedYearKeysRef.current.has(key)) {
          continue;
        }
        try {
          await holidayApi.sync({ country, year });
          syncedYearKeysRef.current.add(key);
        } catch (error: unknown) {
          const msg =
            error instanceof Error
              ? error.message
              : `同步 ${getCountryName(country)} ${year} 年节日失败`;
          message.warning(msg);
        }
      }
    },
    [],
  );

  const fetchHolidays = useCallback(
    async (country: string | null, month: Dayjs): Promise<void> => {
      if (!country) {
        setHolidays([]);
        return;
      }

      setHolidayLoading(true);
      try {
        await ensureYearsSynced(country, month);
        const start = month.startOf('month').subtract(7, 'day').format('YYYY-MM-DD');
        const end = month.endOf('month').add(7, 'day').format('YYYY-MM-DD');
        const data = await holidayApi.list({
          countries: country,
          start,
          end,
          mode: 'workday',
        });
        setHolidays(data);
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : '加载节日失败';
        message.error(msg);
        setHolidays([]);
      } finally {
        setHolidayLoading(false);
      }
    },
    [ensureYearsSynced],
  );

  const refreshHolidays = useCallback(async (): Promise<void> => {
    try {
      const active = await loadPreference();
      await fetchHolidays(active, panelMonth);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : '加载节日偏好失败';
      message.error(msg);
    }
  }, [fetchHolidays, loadPreference, panelMonth]);

  useEffect(() => {
    void refreshHolidays();
  }, [refreshHolidays]);

  const holidaysByDate = useMemo((): Record<string, Holiday[]> => {
    const map: Record<string, Holiday[]> = {};
    for (const item of holidays) {
      const key = toDateKey(item.date);
      if (!map[key]) {
        map[key] = [];
      }
      map[key].push(item);
    }
    return map;
  }, [holidays]);

  const getHolidayLabel = useCallback(
    (dateKey: string): HolidayLabel | null => {
      return buildLabel(holidaysByDate[dateKey] ?? []);
    },
    [holidaysByDate],
  );

  const selectedDayHolidays = useMemo((): Holiday[] => {
    return holidaysByDate[selectedDate.format('YYYY-MM-DD')] ?? [];
  }, [holidaysByDate, selectedDate]);

  const setActiveCountry = useCallback(
    async (code: string): Promise<boolean> => {
      if (!favoriteCountries.includes(code)) {
        message.warning('请先在节日管理中收藏该国家');
        return false;
      }
      if (code === activeCountry) {
        return true;
      }

      setSwitchingCountry(true);
      try {
        const result = await holidayApi.savePreference({
          countries: favoriteCountries,
          activeCountry: code,
        });
        const nextActive = result.preference.activeCountry;
        setFavoriteCountries(result.preference.countries);
        setActiveCountryState(nextActive);
        await fetchHolidays(nextActive, panelMonth);
        message.success(`已切换到 ${getCountryName(code)} 节日`);
        return true;
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : '切换国家失败';
        message.error(msg);
        return false;
      } finally {
        setSwitchingCountry(false);
      }
    },
    [activeCountry, favoriteCountries, fetchHolidays, panelMonth],
  );

  return {
    holidayLoading,
    switchingCountry,
    favoriteCountries,
    activeCountry,
    holidaysByDate,
    getHolidayLabel,
    selectedDayHolidays,
    setActiveCountry,
    refreshHolidays,
  };
}
