import type { ReactElement } from 'react';
import { Button, Empty, Input, Spin, Typography, message } from 'antd';
import {
  ArrowLeftOutlined,
  ReloadOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useHolidayManage } from '@/hooks/use-holiday-manage';
import {
  getCountryName,
  HOLIDAY_MAX_COUNTRIES,
  HOLIDAY_REGION_LABEL,
  type HolidayRegionFilter,
} from '@/lib/holiday-countries';

const FILTER_TAGS: Array<{ key: HolidayRegionFilter; label: string }> = [
  { key: 'trade', label: HOLIDAY_REGION_LABEL.trade },
  { key: 'asia', label: HOLIDAY_REGION_LABEL.asia },
  { key: 'eu', label: HOLIDAY_REGION_LABEL.eu },
];

export function HolidayManagePage(): ReactElement {
  const navigate = useNavigate();
  const {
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
  } = useHolidayManage();

  const handleBack = (): void => {
    if (dirty) {
      const leave = window.confirm('有未保存的更改，确定返回？');
      if (!leave) {
        return;
      }
    }
    void navigate('/calendar');
  };

  const handleSave = async (): Promise<void> => {
    const ok = await save();
    if (ok) {
      void navigate('/calendar');
    }
  };

  const selectedSummary =
    selectedCodes.length === 0
      ? '未选择国家'
      : `已选择 ${selectedCodes.length} 个国家: ${selectedCodes.map(getCountryName).join('、')}`;

  return (
    <div className="mx-auto flex min-h-[calc(100vh-160px)] w-full max-w-5xl flex-col gap-4">
      <div className="relative flex items-center justify-center">
        <Typography.Title level={3} className="!mb-0">
          节日管理
        </Typography.Title>
        <Button
          type="link"
          className="absolute right-0"
          icon={<ArrowLeftOutlined />}
          onClick={handleBack}
        >
          返回
        </Button>
      </div>

      <Input
        size="large"
        allowClear
        placeholder="搜索国家名称或代码..."
        prefix={<SearchOutlined className="text-slate-400" />}
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />

      <div className="flex flex-wrap items-center gap-2">
        {FILTER_TAGS.map((tag) => {
          const active = regionFilter === tag.key;
          return (
            <button
              key={tag.key}
              type="button"
              onClick={() => setRegionFilter(tag.key)}
              className={`rounded-full px-4 py-1.5 text-sm transition-colors ${
                active
                  ? 'bg-sky-100 font-medium text-sky-700'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {tag.label}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => {
            clearSelection();
            message.info('已清空勾选');
          }}
          className="rounded-full border border-slate-200 bg-white px-4 py-1.5 text-sm text-slate-600 hover:bg-slate-50"
        >
          清空
        </button>
      </div>

      <Typography.Text type="secondary" className="text-xs">
        标签用于过滤下方列表，勾选仍需手动点选；最多 {HOLIDAY_MAX_COUNTRIES}{' '}
        个国家。保存时仅在国家列表变化时同步当年节日；也可手动「重新同步当年」。
      </Typography.Text>

      <Spin spinning={loading}>
        <div className="flex-1 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          {groupedCountries.length === 0 ? (
            <Empty description="没有匹配的国家" className="py-16" />
          ) : (
            <div className="flex flex-col gap-6">
              {groupedCountries.map((group) => (
                <section key={group.region} className="flex flex-col gap-3">
                  <Typography.Title level={5} className="!mb-0 text-slate-700">
                    {group.title}
                  </Typography.Title>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                    {group.items.map((item) => {
                      const checked = selectedCodes.includes(item.code);
                      return (
                        <button
                          key={item.code}
                          type="button"
                          onClick={() => toggleCountry(item.code)}
                          className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left transition-all ${
                            checked
                              ? 'border-sky-200 bg-sky-50 text-sky-800'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                          }`}
                        >
                          <span className="text-sm font-medium">
                            {item.code} {item.name}
                          </span>
                          {checked ? (
                            <span className="text-xs text-sky-500">已选</span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>
      </Spin>

      <div className="sticky bottom-0 z-10 -mx-2 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white/95 px-4 py-3 shadow-sm backdrop-blur">
        <div className="text-sm text-slate-600">
          {selectedSummary}
          {dirty ? (
            <span className="ml-2 text-xs text-amber-600">· 有未保存更改</span>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            icon={<ReloadOutlined />}
            loading={syncing}
            disabled={saving || loading}
            onClick={() => void syncCurrentYear()}
          >
            重新同步当年
          </Button>
          <Button
            type="primary"
            size="large"
            loading={saving}
            disabled={syncing}
            onClick={() => void handleSave()}
          >
            保存
          </Button>
        </div>
      </div>
    </div>
  );
}
