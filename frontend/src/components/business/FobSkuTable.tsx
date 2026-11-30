import { useRef } from 'react';
import type { ReactElement } from 'react';
import { Button, Card, Input, InputNumber, Select, Space, Table, Typography, message } from 'antd';
import { DeleteOutlined, DownloadOutlined, PlusOutlined, UploadOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { PRICE_TYPE_OPTIONS, type FobSkuInput } from '@/lib/fob-calc';
import { FOB_EXCEL_ACCEPT, downloadFobSkuTemplate } from '@/lib/fob-excel';

interface FobSkuTableProps {
  skus: FobSkuInput[];
  onUpdate: (id: string, patch: Partial<FobSkuInput>) => void;
  onAdd: () => void;
  onRemove: (id: string) => void;
  onImport: (file: File) => Promise<void>;
}

function toNumber(value: number | string | null): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

export function FobSkuTable({
  skus,
  onUpdate,
  onAdd,
  onRemove,
  onImport,
}: FobSkuTableProps): ReactElement {
  const inputRef = useRef<HTMLInputElement>(null);

  const columns: ColumnsType<FobSkuInput> = [
    {
      title: 'SKU',
      width: 120,
      render: (_, row) => (
        <Input
          size="small"
          value={row.sku}
          onChange={(event) => onUpdate(row.id, { sku: event.target.value })}
        />
      ),
    },
    {
      title: '品名',
      width: 140,
      render: (_, row) => (
        <Input
          size="small"
          value={row.name}
          onChange={(event) => onUpdate(row.id, { name: event.target.value })}
        />
      ),
    },
    {
      title: '价格类型',
      width: 120,
      render: (_, row) => (
        <Select
          size="small"
          className="w-full"
          value={row.priceType}
          options={PRICE_TYPE_OPTIONS}
          onChange={(value) => onUpdate(row.id, { priceType: value })}
        />
      ),
    },
    numberColumn('工厂价 RMB', 'factoryPriceRmb', 110, 4),
    numberColumn('长 cm', 'lengthCm', 80, 1),
    numberColumn('宽 cm', 'widthCm', 80, 1),
    numberColumn('高 cm', 'heightCm', 80, 1),
    numberColumn('单箱 CBM', 'supplierCbm', 100, 4),
    numberColumn('每箱装量', 'piecesPerCarton', 90, 0),
    numberColumn('订单数量', 'orderQty', 90, 0),
    numberColumn('单箱毛重 kg', 'grossWeightKg', 110, 3),
    numberColumn('单件净重 kg', 'netWeightKg', 110, 3),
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

  function numberColumn(
    title: string,
    key: 'factoryPriceRmb' | 'lengthCm' | 'widthCm' | 'heightCm' | 'supplierCbm' | 'piecesPerCarton' | 'orderQty' | 'grossWeightKg' | 'netWeightKg',
    width: number,
    precision: number,
  ): ColumnsType<FobSkuInput>[number] {
    return {
      title,
      width,
      render: (_, row) => (
        <InputNumber
          size="small"
          className="w-full"
          min={0}
          controls={false}
          precision={precision}
          value={row[key]}
          onChange={(value) => onUpdate(row.id, { [key]: toNumber(value) })}
        />
      ),
    };
  }

  const handleFile = (file: File | undefined): void => {
    if (!file) {
      return;
    }
    void onImport(file).catch((error: unknown) => {
      message.error(error instanceof Error ? error.message : '导入失败');
    });
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  return (
    <Card
      title="3. 每个 SKU"
      extra={
        <Space>
          <Button icon={<DownloadOutlined />} onClick={downloadFobSkuTemplate}>
            下载模板
          </Button>
          <Button icon={<UploadOutlined />} onClick={() => inputRef.current?.click()}>
            导入
          </Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={onAdd}>
            添加一行
          </Button>
        </Space>
      }
    >
      <input
        ref={inputRef}
        type="file"
        accept={FOB_EXCEL_ACCEPT}
        className="hidden"
        onChange={(event) => handleFile(event.target.files?.[0])}
      />
      <Table
        size="small"
        rowKey="id"
        pagination={skus.length > 8 ? { pageSize: 8, showSizeChanger: false } : false}
        scroll={{ x: 1400 }}
        dataSource={skus}
        columns={columns}
      />
      <Typography.Paragraph type="secondary" className="!mb-0 !mt-3 text-xs">
        箱数 = 订单数量 ÷ 每箱装量，向上取整。体积和每件本地费用都按实装件数算。长宽高齐全时用尺寸换算 CBM；只有供应商 CBM 时才用供应商的数。净重不参与计费。
      </Typography.Paragraph>
    </Card>
  );
}
