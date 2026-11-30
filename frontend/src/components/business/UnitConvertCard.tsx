import type { ReactElement } from 'react';
import { Button, Input, Typography, message } from 'antd';
import { CopyOutlined } from '@ant-design/icons';
import { useUnitPair } from '@/hooks/use-unit-pair';
import {
  formatConvertNumber,
  type UnitPairDef,
} from '@/lib/unit-convert';

interface UnitConvertCardProps {
  pair: UnitPairDef;
  icon: ReactElement;
  accentClass: string;
}

interface UnitFieldProps {
  label: string;
  unit: string;
  value: string;
  onChange: (raw: string) => void;
}

async function copyText(text: string, okMessage: string): Promise<void> {
  if (!text) {
    return;
  }
  try {
    await navigator.clipboard.writeText(text);
    message.success(okMessage);
  } catch {
    message.error('复制失败，请手动选择文本复制');
  }
}

function UnitField({
  label,
  unit,
  value,
  onChange,
}: UnitFieldProps): ReactElement {
  const handleCopy = (): void => {
    void copyText(value, `已复制 ${value} ${unit}`);
  };

  return (
    <div className="min-w-0">
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <Typography.Text type="secondary" className="text-xs">
          {label}
        </Typography.Text>
        <Button
          type="link"
          size="small"
          className="h-auto px-0"
          disabled={!value}
          icon={<CopyOutlined />}
          onClick={handleCopy}
        >
          复制
        </Button>
      </div>
      <Input
        size="large"
        value={value}
        placeholder="输入数值"
        addonAfter={unit}
        onChange={(event) => onChange(event.target.value)}
        onFocus={(event) => event.target.select()}
        inputMode="decimal"
      />
    </div>
  );
}

export function UnitConvertCard({
  pair,
  icon,
  accentClass,
}: UnitConvertCardProps): ReactElement {
  const {
    leftText,
    rightText,
    parsed,
    source,
    setLeftText,
    setRightText,
    clear,
  } = useUnitPair(pair.leftToRight, pair.rightToLeft);

  const equation = buildEquation(pair, parsed, source, leftText, rightText);

  const handleCopyEquation = (): void => {
    if (!equation) {
      return;
    }
    void copyText(equation, '已复制换算结果');
  };

  return (
    <div
      className={`flex h-full flex-col rounded-2xl border p-5 shadow-sm ${accentClass}`}
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-lg">{icon}</span>
          <Typography.Text strong>{pair.title}</Typography.Text>
        </div>
        <Button type="link" size="small" className="h-auto px-0" onClick={clear}>
          清空
        </Button>
      </div>

      <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-[1fr_auto_1fr]">
        <UnitField
          label={pair.leftName}
          unit={pair.leftUnit}
          value={leftText}
          onChange={setLeftText}
        />
        <span className="mb-3 hidden justify-self-center text-lg text-slate-300 sm:block">
          =
        </span>
        <UnitField
          label={pair.rightName}
          unit={pair.rightUnit}
          value={rightText}
          onChange={setRightText}
        />
      </div>

      <div className="mt-4 flex min-h-10 items-center justify-between gap-2">
        {equation ? (
          <button
            type="button"
            className="min-w-0 cursor-pointer truncate border-0 bg-transparent p-0 text-left text-sm text-slate-600 hover:text-slate-900"
            title="点击复制整句"
            onClick={handleCopyEquation}
          >
            {equation}
          </button>
        ) : (
          <Typography.Text type="secondary" className="text-xs">
            {pair.formula}
          </Typography.Text>
        )}
      </div>
    </div>
  );
}

function buildEquation(
  pair: UnitPairDef,
  parsed: number | null,
  source: 'left' | 'right' | null,
  leftText: string,
  rightText: string,
): string {
  if (parsed === null || source === null || !leftText || !rightText) {
    return '';
  }
  const fromValue = formatConvertNumber(parsed);
  const toValue = source === 'left' ? rightText : leftText;
  const fromUnit = source === 'left' ? pair.leftUnit : pair.rightUnit;
  const toUnit = source === 'left' ? pair.rightUnit : pair.leftUnit;
  return `${fromValue} ${fromUnit} = ${toValue} ${toUnit}`;
}
