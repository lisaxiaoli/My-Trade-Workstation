import type { ReactElement } from 'react';
import { Card } from 'antd';

export function NewsPage(): ReactElement {
  return (
    <Card title="资讯">
      <p className="text-gray-500">资讯页面占位，后续接入行业资讯。</p>
    </Card>
  );
}
