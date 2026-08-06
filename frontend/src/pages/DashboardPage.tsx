import type { ReactElement } from 'react';
import { Card } from 'antd';

export function DashboardPage(): ReactElement {
  return (
    <Card title="工作台">
      <p className="text-gray-500">工作台页面占位，后续接入数据概览。</p>
    </Card>
  );
}
