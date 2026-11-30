import type { ReactElement } from 'react';
import { Tabs, Typography } from 'antd';
import {
  BorderOuterOutlined,
  CalculatorOutlined,
  ColumnHeightOutlined,
  InboxOutlined,
} from '@ant-design/icons';
import { UnitConvertCard } from '@/components/business/UnitConvertCard';
import { FobCalculatorPanel } from '@/components/business/FobCalculatorPanel';
import { UNIT_PAIRS, type UnitPairId } from '@/lib/unit-convert';

const PAIR_UI: Record<
  UnitPairId,
  { icon: ReactElement; accentClass: string }
> = {
  length: {
    icon: <ColumnHeightOutlined />,
    accentClass: 'border-sky-100 bg-sky-50/50',
  },
  weight: {
    icon: <InboxOutlined />,
    accentClass: 'border-amber-100 bg-amber-50/50',
  },
  area: {
    icon: <BorderOuterOutlined />,
    accentClass: 'border-emerald-100 bg-emerald-50/50',
  },
};

export function TableAssistantPage(): ReactElement {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-4">
      <div>
        <Typography.Title level={3} className="!mb-1">
          表格小助手
        </Typography.Title>
        <Typography.Text type="secondary">
          报价单里的单位换算，以及从工厂价算出 FOB（USD）。FOB 只加起运地本地费用，不含海运费。
        </Typography.Text>
      </div>

      <Tabs
        defaultActiveKey="unit-convert"
        items={[
          {
            key: 'fob',
            label: (
              <span>
                <CalculatorOutlined className="mr-1" />
                FOB（USD）计算器
              </span>
            ),
            children: <FobCalculatorPanel />,
          },
          {
            key: 'unit-convert',
            label: '常用单位换算',
            children: (
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                {UNIT_PAIRS.map((pair) => (
                  <UnitConvertCard
                    key={pair.id}
                    pair={pair}
                    icon={PAIR_UI[pair.id].icon}
                    accentClass={PAIR_UI[pair.id].accentClass}
                  />
                ))}
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}
