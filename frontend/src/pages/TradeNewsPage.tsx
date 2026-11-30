import type { ReactElement } from 'react';
import {
  Button,
  Card,
  DatePicker,
  Empty,
  Input,
  Pagination,
  Select,
  Space,
  Tag,
  Typography,
} from 'antd';
import { LinkOutlined, ReloadOutlined, SyncOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import type { Dayjs } from 'dayjs';
import {
  useTradeNews,
  type TradeNewsDatePreset,
} from '@/hooks/use-trade-news';

const { RangePicker } = DatePicker;

const TOPIC_COLOR: Record<string, string> = {
  packaging: 'purple',
  customs: 'cyan',
  inspection: 'green',
  tariff: 'orange',
  sanction: 'red',
  'trade-remedy': 'volcano',
  logistics: 'blue',
  policy: 'geekblue',
  other: 'default',
};

const DATE_PRESET_OPTIONS: Array<{
  value: TradeNewsDatePreset;
  label: string;
}> = [
  { value: 'all', label: '全部时间' },
  { value: '7d', label: '近 7 天' },
  { value: '30d', label: '近 30 天' },
  { value: '90d', label: '近 90 天' },
  { value: 'custom', label: '自定义' },
];

function topicLabel(
  topic: string,
  options: Array<{ value: string; label: string }> | undefined,
): string {
  return options?.find((o) => o.value === topic)?.label ?? topic;
}

function sourceLabel(
  source: string,
  options: Array<{ value: string; label: string }> | undefined,
): string {
  return options?.find((o) => o.value === source)?.label ?? source;
}

export function TradeNewsPage(): ReactElement {
  const {
    loading,
    syncing,
    items,
    total,
    page,
    pageSize,
    topic,
    source,
    keyword,
    datePreset,
    dateRange,
    meta,
    latestSync,
    setTopic,
    setSource,
    setKeyword,
    setDatePreset,
    setDateRange,
    setPage,
    reload,
    syncNow,
  } = useTradeNews();

  const handleRangeChange = (
    values: [Dayjs | null, Dayjs | null] | null,
  ): void => {
    if (!values?.[0] || !values[1]) {
      setDateRange(null);
      return;
    }
    setDateRange([values[0], values[1]]);
  };

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <Typography.Title level={4} style={{ margin: 0 }}>
              外贸资讯
            </Typography.Title>
            <Typography.Text type="secondary">
              {latestSync
                ? `上次同步：${dayjs(latestSync.startedAt).format('YYYY-MM-DD HH:mm')}（${latestSync.status}）`
                : '尚未同步，可点击「立即同步」拉取'}
            </Typography.Text>
          </div>
          <Space>
            <Button icon={<ReloadOutlined />} onClick={() => void reload()}>
              刷新
            </Button>
            <Button
              type="primary"
              icon={<SyncOutlined spin={syncing} />}
              loading={syncing}
              onClick={() => void syncNow()}
            >
              立即同步
            </Button>
          </Space>
        </div>

        <Space wrap className="mb-4">
          <Select
            allowClear
            placeholder="全部主题"
            style={{ width: 180 }}
            value={topic || undefined}
            options={meta?.topics.map((t) => ({
              value: t.value,
              label: t.label,
            }))}
            onChange={(v) => setTopic(v ?? '')}
          />
          <Select
            allowClear
            placeholder="全部来源"
            style={{ width: 220 }}
            value={source || undefined}
            options={meta?.sources.map((s) => ({
              value: s.value,
              label: s.label,
            }))}
            onChange={(v) => setSource(v ?? '')}
          />
          <Select
            style={{ width: 120 }}
            value={datePreset === 'custom' ? 'custom' : datePreset}
            options={DATE_PRESET_OPTIONS}
            onChange={(v: TradeNewsDatePreset) => setDatePreset(v)}
          />
          <RangePicker
            allowClear
            value={dateRange}
            disabledDate={(current) =>
              Boolean(current && current.isAfter(dayjs().endOf('day')))
            }
            onChange={handleRangeChange}
          />
          <Input.Search
            allowClear
            placeholder="搜索标题 / 摘要"
            style={{ width: 260 }}
            defaultValue={keyword}
            onSearch={(v) => setKeyword(v)}
          />
        </Space>

        {items.length === 0 && !loading ? (
          <Empty
            description={
              dateRange
                ? '该时间范围内暂无资讯'
                : '暂无资讯，请先点击「立即同步」'
            }
          />
        ) : (
          <div className="flex flex-col gap-3">
            {items.map((item) => (
              <Card key={item.id} size="small" loading={loading}>
                <div className="flex flex-col gap-2">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <Typography.Link
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-base font-medium"
                    >
                      {item.title} <LinkOutlined />
                    </Typography.Link>
                    <Space size={4} wrap>
                      <Tag color={TOPIC_COLOR[item.topic] ?? 'default'}>
                        {topicLabel(item.topic, meta?.topics)}
                      </Tag>
                      <Tag>
                        {sourceLabel(item.source, meta?.sources)}
                      </Tag>
                    </Space>
                  </div>
                  {item.summary ? (
                    <Typography.Paragraph
                      type="secondary"
                      ellipsis={{ rows: 2 }}
                      style={{ marginBottom: 0 }}
                    >
                      {item.summary}
                    </Typography.Paragraph>
                  ) : null}
                  <Typography.Text type="secondary" className="text-xs">
                    {item.publishedAt
                      ? dayjs(item.publishedAt).format('YYYY-MM-DD HH:mm')
                      : '发布时间未知'}
                  </Typography.Text>
                </div>
              </Card>
            ))}
          </div>
        )}

        {total > pageSize ? (
          <div className="mt-4 flex justify-end">
            <Pagination
              current={page}
              pageSize={pageSize}
              total={total}
              showSizeChanger={false}
              onChange={(p) => setPage(p)}
            />
          </div>
        ) : null}
      </Card>
    </div>
  );
}
