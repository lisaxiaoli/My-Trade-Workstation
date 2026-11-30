import type { ReactElement } from 'react';
import {
  Alert,
  Button,
  Card,
  Input,
  InputNumber,
  Popover,
  Select,
  Space,
  Switch,
  Table,
  Tag,
  Tooltip,
  Typography,
} from 'antd';
import { DeleteOutlined, PlusOutlined, SearchOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import type { FobCharge } from '@/types/api';
import {
  BASIS_OPTIONS,
  formatFixed,
  inferChargeCode,
  type FobCalcResult,
  type FobDraft,
} from '@/lib/fob-calc';

interface FobChargePanelProps {
  draft: FobDraft;
  result: FobCalcResult;
  searching: boolean;
  canSearch: boolean;
  onSearch: () => void;
  onUpdate: (id: string, patch: Partial<FobCharge>) => void;
  onAdd: () => void;
  onRemove: (id: string) => void;
}

function toNumber(value: number | string | null): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

export function FobChargePanel({
  draft,
  result,
  searching,
  canSearch,
  onSearch,
  onUpdate,
  onAdd,
  onRemove,
}: FobChargePanelProps): ReactElement {
  const columns: ColumnsType<FobCharge> = [
    {
      title: '计入',
      width: 64,
      render: (_, row) => (
        <Switch
          size="small"
          checked={row.included}
          onChange={(checked) => onUpdate(row.id, { included: checked })}
        />
      ),
    },
    {
      title: '费用',
      width: 160,
      render: (_, row) => (
        <Input
          size="small"
          value={row.name}
          placeholder="费用名称"
          onChange={(event) => {
            const name = event.target.value;
            const inferred = inferChargeCode(name);
            onUpdate(row.id, { name, code: inferred === 'other' ? row.code : inferred });
          }}
        />
      ),
    },
    {
      title: '金额',
      width: 110,
      render: (_, row) => (
        <InputNumber
          size="small"
          className="w-full"
          min={0}
          controls={false}
          value={row.amount}
          onChange={(value) => onUpdate(row.id, { amount: toNumber(value) })}
        />
      ),
    },
    {
      title: '币种',
      width: 90,
      render: (_, row) => (
        <Select
          size="small"
          className="w-full"
          value={row.currency}
          options={[
            { value: 'CNY', label: 'CNY' },
            { value: 'USD', label: 'USD' },
          ]}
          onChange={(value) => onUpdate(row.id, { currency: value })}
        />
      ),
    },
    {
      title: '计费',
      width: 110,
      render: (_, row) => (
        <Select
          size="small"
          className="w-full"
          value={row.basis}
          options={BASIS_OPTIONS}
          onChange={(value) => onUpdate(row.id, { basis: value })}
        />
      ),
    },
    {
      title: '性质',
      width: 110,
      render: (_, row) => (
        <Select
          size="small"
          className="w-full"
          value={row.confidence}
          options={[
            { value: 'estimated', label: '估算' },
            { value: 'confirmed', label: '已确认' },
          ]}
          onChange={(value) => onUpdate(row.id, { confidence: value })}
        />
      ),
    },
    {
      title: '本票合计',
      width: 120,
      render: (_, row) => {
        const line = result.chargeLines.find((item) => item.id === row.id);
        if (!row.included) {
          return <Typography.Text type="secondary">不计入</Typography.Text>;
        }
        if (line?.reason) {
          return <Typography.Text type="warning">{line.reason}</Typography.Text>;
        }
        return formatFixed(line?.totalUsd ?? null, 2);
      },
    },
    {
      title: '来源',
      width: 220,
      render: (_, row) => <ChargeSource charge={row} onUpdate={onUpdate} />,
    },
    {
      title: '',
      width: 48,
      fixed: 'right',
      render: (_, row) => (
        <Button
          type="text"
          size="small"
          danger
          icon={<DeleteOutlined />}
          onClick={() => onRemove(row.id)}
        />
      ),
    },
  ];

  const search = draft.lastSearch;

  return (
    <Card
      title="4. FOB Local 费用"
      extra={
        <Space>
          <Button icon={<PlusOutlined />} onClick={onAdd}>
            手动添加
          </Button>
          <Tooltip title={canSearch ? '按当前城市、地址、港口和柜型检索' : '请先填写工厂城市和起运港'}>
            <span>
              <Button
                type="primary"
                icon={<SearchOutlined />}
                loading={searching}
                disabled={!canSearch}
                onClick={onSearch}
              >
                AI搜索FOB Local费用
              </Button>
            </span>
          </Tooltip>
        </Space>
      }
    >
      <Alert
        type="info"
        showIcon
        className="mb-3"
        message="这里只收起运地本地费用：拖车、码头、文件、报关、VGM、港杂和封条。不含海运费。AI 结果都是公开信息估算，没有可核对来源的金额不会填进来。"
      />
      {search ? (
        <div className="mb-3 flex flex-col gap-2">
          <Typography.Text>
            {search.summary}
            <Typography.Text type="secondary">
              {' '}
              · {search.locationLabel} · {dayjs(search.searchedAt).format('YYYY-MM-DD HH:mm')}
            </Typography.Text>
          </Typography.Text>
          {search.gaps.length > 0 ? (
            <Alert
              type="warning"
              showIcon
              message="这些费用没有可靠金额，没有自动填入"
              description={
                <ul className="mb-0 pl-4">
                  {search.gaps.map((gap) => (
                    <li key={gap}>{gap}</li>
                  ))}
                </ul>
              }
            />
          ) : null}
          {search.citations.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {search.citations.map((item) => (
                <a key={item.url} href={item.url} target="_blank" rel="noreferrer">
                  <Tag>{item.siteName || item.title || item.url}</Tag>
                </a>
              ))}
            </div>
          ) : null}
        </div>
      ) : (
        <Typography.Paragraph type="secondary">
          填好路线后搜索公开报价，或直接手填货代报价。手填的费用默认记为已确认。
        </Typography.Paragraph>
      )}
      <Table
        size="small"
        rowKey="id"
        pagination={false}
        scroll={{ x: 1100 }}
        dataSource={draft.charges}
        columns={columns}
        locale={{ emptyText: '还没有费用' }}
      />
      <Typography.Paragraph type="secondary" className="!mb-0 !mt-3 text-xs">
        每千克按单箱毛重合计。每件费用直接加到每件价格上，其余费用按各 SKU 的体积占比分摊。
      </Typography.Paragraph>
    </Card>
  );
}

function ChargeSource({
  charge,
  onUpdate,
}: {
  charge: FobCharge;
  onUpdate: (id: string, patch: Partial<FobCharge>) => void;
}): ReactElement {
  const editor = (
    <div className="flex w-72 flex-col gap-2">
      <Input
        size="small"
        placeholder="来源标题"
        value={charge.sourceTitle}
        onChange={(event) => onUpdate(charge.id, { sourceTitle: event.target.value })}
      />
      <Input
        size="small"
        placeholder="https://来源链接"
        value={charge.sourceUrl}
        onChange={(event) => onUpdate(charge.id, { sourceUrl: event.target.value })}
      />
      <Input
        size="small"
        placeholder="来源日期"
        value={charge.sourceDate}
        onChange={(event) => onUpdate(charge.id, { sourceDate: event.target.value })}
      />
      <Input
        size="small"
        placeholder="备注，例如 40HQ 义乌到宁波"
        value={charge.note}
        onChange={(event) => onUpdate(charge.id, { note: event.target.value })}
      />
    </div>
  );

  return (
    <div className="min-w-0">
      {charge.sourceUrl ? (
        <a href={charge.sourceUrl} target="_blank" rel="noreferrer" className="block truncate">
          {charge.sourceTitle || charge.sourceUrl}
        </a>
      ) : (
        <Typography.Text type="secondary">{charge.origin === 'ai' ? '搜索未附链接' : '手填'}</Typography.Text>
      )}
      <div className="flex items-center gap-2 text-xs text-neutral-500">
        <span className="truncate">{[charge.sourceDate, charge.note].filter(Boolean).join(' · ')}</span>
        <Popover trigger="click" content={editor}>
          <Button type="link" size="small" className="h-auto px-0">
            修改来源
          </Button>
        </Popover>
      </div>
    </div>
  );
}
