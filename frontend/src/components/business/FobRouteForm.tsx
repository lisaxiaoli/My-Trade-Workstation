import type { ReactElement } from 'react';
import { AutoComplete, Button, Card, Input, InputNumber, Radio, Typography } from 'antd';
import type { FobContainerType } from '@/types/api';
import {
  CONTAINER_PRESETS,
  PORT_OPTIONS,
  PROVINCE_OPTIONS,
  type FobDraft,
} from '@/lib/fob-calc';
import type { FobRoutePatch } from '@/hooks/use-fob-calculator';

interface FobRouteFormProps {
  draft: FobDraft;
  onPatch: (patch: FobRoutePatch) => void;
  onContainerTypeChange: (type: FobContainerType) => void;
  onRestoreContainerPreset: () => void;
}

function FieldLabel({ label, required }: { label: string; required?: boolean }): ReactElement {
  return (
    <div className="mb-1 text-sm text-neutral-600">
      {required ? <span className="mr-1 text-red-500">*</span> : null}
      {label}
    </div>
  );
}

function toNumber(value: number | string | null): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

export function FobRouteForm({
  draft,
  onPatch,
  onContainerTypeChange,
  onRestoreContainerPreset,
}: FobRouteFormProps): ReactElement {
  const preset = CONTAINER_PRESETS[draft.containerType];
  const presetChanged = draft.capacityCustom || draft.payloadCustom;

  return (
    <>
      <Card title="1. 工厂和起运港">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          <div>
            <FieldLabel label="国家" required />
            <Input
              value={draft.country}
              maxLength={40}
              onChange={(event) => onPatch({ country: event.target.value })}
            />
          </div>
          <div>
            <FieldLabel label="省份" />
            <AutoComplete
              className="w-full"
              value={draft.province}
              options={PROVINCE_OPTIONS.map((value) => ({ value }))}
              onChange={(value) => onPatch({ province: value })}
            />
          </div>
          <div>
            <FieldLabel label="城市" required />
            <Input
              value={draft.city}
              maxLength={40}
              placeholder="例如义乌"
              onChange={(event) => onPatch({ city: event.target.value })}
            />
          </div>
          <div>
            <FieldLabel label="起运港" required />
            <AutoComplete
              className="w-full"
              value={draft.port}
              placeholder="例如宁波"
              options={PORT_OPTIONS.map((value) => ({ value }))}
              onChange={(value) => onPatch({ port: value })}
            />
          </div>
          <div className="md:col-span-2 xl:col-span-4">
            <FieldLabel label="工厂地址或工业区" />
            <Input
              value={draft.address}
              maxLength={200}
              placeholder="选填，地址越具体，拖车费搜索越接近这条线路"
              onChange={(event) => onPatch({ address: event.target.value })}
            />
          </div>
        </div>
      </Card>

      <Card
        title="2. 柜型、汇率和柜容"
        extra={
          <Button type="link" disabled={!presetChanged} onClick={onRestoreContainerPreset}>
            恢复{draft.containerType}参考值
          </Button>
        }
      >
        <div className="mb-4">
          <FieldLabel label="柜型" required />
          <Radio.Group
            optionType="button"
            buttonStyle="solid"
            value={draft.containerType}
            onChange={(event) => onContainerTypeChange(event.target.value as FobContainerType)}
            options={[
              { value: '20GP', label: '20GP' },
              { value: '40GP', label: '40GP' },
              { value: '40HQ', label: '40HQ' },
            ]}
          />
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          <div>
            <FieldLabel label="汇率（人民币 / 美元）" required />
            <InputNumber
              className="w-full"
              min={0}
              step={0.01}
              precision={4}
              placeholder="例如 7.10"
              value={draft.exchangeRate}
              onChange={(value) => onPatch({ exchangeRate: toNumber(value) })}
            />
          </div>
          <div>
            <FieldLabel label="单柜可装 CBM" required />
            <InputNumber
              className="w-full"
              min={1}
              step={0.5}
              value={draft.containerCapacityCbm}
              onChange={(value) => onPatch({ containerCapacityCbm: toNumber(value) })}
            />
          </div>
          <div>
            <FieldLabel label="单柜限重 kg" />
            <InputNumber
              className="w-full"
              min={0}
              step={100}
              value={draft.containerPayloadKg}
              onChange={(value) => onPatch({ containerPayloadKg: toNumber(value) })}
            />
          </div>
          <div>
            <FieldLabel label="票数" />
            <InputNumber
              className="w-full"
              min={1}
              max={99}
              precision={0}
              value={draft.shipmentCount}
              onChange={(value) => onPatch({ shipmentCount: toNumber(value) ?? 1 })}
            />
          </div>
          <div>
            <FieldLabel label="单箱毛重上限 kg" />
            <InputNumber
              className="w-full"
              min={0}
              placeholder="不填则不检查"
              value={draft.cartonGrossLimitKg}
              onChange={(value) => onPatch({ cartonGrossLimitKg: toNumber(value) })}
            />
          </div>
        </div>
        <Typography.Paragraph type="secondary" className="!mb-0 !mt-3 text-xs">
          {draft.containerType} 的参考装载是 {preset.capacityCbm} CBM、限重 {preset.payloadKg} kg，可以按货代实际限制修改。
          按票计费的费用会乘以票数。价格类型只作标注，不会自动加税或扣税。
        </Typography.Paragraph>
      </Card>
    </>
  );
}
