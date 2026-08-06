import type { ReactElement } from 'react';
import { Card } from 'antd';

export function TodoPage(): ReactElement {
  return (
    <Card title="待办">
      <p className="text-gray-500">待办页面占位，后续接入待办事项。</p>
    </Card>
  );
}
