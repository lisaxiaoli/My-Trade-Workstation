import { createRoot } from 'react-dom/client';
import { ConfigProvider } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import App from '@/App';
import '@/styles/index.css';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('未找到根节点 #root');
}

createRoot(rootElement).render(
  <ConfigProvider locale={zhCN}>
    <App />
  </ConfigProvider>,
);
