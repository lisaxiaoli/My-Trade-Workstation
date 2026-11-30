import type { ReactElement } from 'react';
import { Alert, Button, Card, Statistic, Table, Tag, Typography } from 'antd';
import { DownloadOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import {
  formatFixed,
  priceTypeLabel,
  type FobCalcResult,
  type FobDraft,
  type FobSkuResult,
} from '@/lib/fob-calc';
import { exportFobQuote } from '@/lib/fob-excel';

interface FobResultPanelProps {
  draft: FobDraft;
  result: FobCalcResult;
}

export function FobResultPanel({ draft, result }: FobResultPanelProps): ReactElement {
  const columns: ColumnsType<FobSkuResult> = [
    { title: 'SKU', dataIndex: 'sku', width: 120, fixed: 'left' },
    { title: '品名', dataIndex: 'name', width: 140 },
    {
      title: '价格类型',
      width: 110,
      render: (_, row) => priceTypeLabel(row.priceType),
    },
    {
      title: '工厂价 RMB',
      width: 120,
      render: (_, row) => formatFixed(row.factoryPriceRmb, 4),
    },
    {
      title: '工厂价 USD',
      width: 120,
      render: (_, row) => formatFixed(row.factoryPriceUsd, 4),
    },
    { title: '外箱尺寸 cm', dataIndex: 'cartonSize', width: 140 },
    {
      title: '单箱 CBM',
      width: 100,
      render: (_, row) => formatFixed(row.cartonCbm, 4),
    },
    {
      title: '每箱装量',
      width: 90,
      render: (_, row) => row.piecesPerCarton ?? '—',
    },
    {
      title: '箱数',
      width: 70,
      render: (_, row) => row.cartonQty ?? '—',
    },
    {
      title: '实装件数',
      width: 90,
      render: (_, row) => row.actualPcs ?? '—',
    },
    {
      title: '总体积 CBM',
      width: 110,
      render: (_, row) => formatFixed(row.totalCbm, 4),
    },
    {
      title: 'FOB Local USD/PCS',
      width: 150,
      render: (_, row) => formatFixed(row.localPerPcs, 4),
    },
    {
      title: 'FOB Price USD/PCS',
      width: 160,
      render: (_, row) => formatFixed(row.fobPriceUsd, 4),
    },
    {
      title: '提示',
      width: 220,
      render: (_, row) =>
        row.flags.length > 0 ? (
          <span className="text-xs text-amber-700">{row.flags.join('；')}</span>
        ) : (
          '—'
        ),
    },
  ];

  return (
    <Card
      title="5. 计算结果"
      extra={
        <Button
          type="primary"
          icon={<DownloadOutlined />}
          disabled={result.skus.length === 0}
          onClick={() => exportFobQuote(draft, result)}
        >
          导出报价表
        </Button>
      }
    >
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        <Statistic title="总 CBM" value={formatFixed(result.totalCbm, 3)} />
        <Statistic title={`预计柜数（${draft.containerType}）`} value={result.containerQty} suffix="个" />
        <Statistic title="拖车费 USD" value={formatFixed(result.truckingUsd, 2)} />
        <Statistic title="港杂及其他 USD" value={formatFixed(result.otherLocalUsd, 2)} />
        <Statistic title="FOB Local 合计 USD" value={formatFixed(result.totalLocalUsd, 2)} />
        <Statistic
          title="汇率 RMB/USD"
          value={draft.exchangeRate == null ? '—' : formatFixed(draft.exchangeRate, 4)}
        />
      </div>
      <div className="mb-3 flex flex-col gap-2">
        {result.warnings.map((item) => (
          <Alert
            key={item.message}
            type={item.level}
            showIcon
            message={item.message}
          />
        ))}
      </div>
      <Table
        size="small"
        rowKey="id"
        pagination={false}
        scroll={{ x: 1600 }}
        dataSource={result.skus}
        columns={columns}
        locale={{ emptyText: '填写 SKU 后这里会显示每一行的 FOB' }}
        rowClassName={(row) => (row.flags.some((flag) => flag.startsWith('缺少')) ? 'bg-amber-50' : '')}
      />
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Tag>总毛重 {formatFixed(result.chargeableWeightKg, 1)} kg</Tag>
        <Tag>实装 {result.totalActualPcs} 件</Tag>
        <Typography.Text type="secondary" className="text-xs">
          FOB Price = 工厂价 USD + FOB Local。Local 按体积占比分到每个 SKU，再除以实装件数。不含海运费和目的港费用。
        </Typography.Text>
      </div>
    </Card>
  );
}
