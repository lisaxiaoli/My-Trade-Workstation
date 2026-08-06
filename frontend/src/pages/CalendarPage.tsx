import type { ReactElement } from 'react';
import { Card } from 'antd';

export function CalendarPage(): ReactElement {
  return (
    <Card title="日程">
      <p className="text-gray-500">日程页面占位，后续接入日历事件。</p>
    </Card>
  );
}
