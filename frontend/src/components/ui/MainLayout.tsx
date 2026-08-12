import { useMemo, useState } from 'react';
import type { ReactElement } from 'react';
import { Layout, Menu, theme, Typography } from 'antd';
import type { MenuProps } from 'antd';
import {
  BookOutlined,
  CalendarOutlined,
  CheckSquareOutlined,
  DashboardOutlined,
  FormOutlined,
  ReadOutlined,
  ShopOutlined,
  UnorderedListOutlined,
} from '@ant-design/icons';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';

const { Header, Sider, Content } = Layout;

type MenuItem = Required<MenuProps>['items'][number];

const menuItems: MenuItem[] = [
  { key: '/', icon: <DashboardOutlined />, label: '工作台' },
  { key: '/checklists', icon: <CheckSquareOutlined />, label: '自查清单' },
  { key: '/prompt-templates', icon: <FormOutlined />, label: '提示词模板' },
  { key: '/supplier-assessments', icon: <ShopOutlined />, label: '供应商评估' },
  { key: '/calendar', icon: <CalendarOutlined />, label: '日程' },
  { key: '/notebooks', icon: <BookOutlined />, label: '笔记本' },
  { key: '/todos', icon: <UnorderedListOutlined />, label: '待办' },
  { key: '/trade-news', icon: <ReadOutlined />, label: '外贸资讯' },
];

export function MainLayout(): ReactElement {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const {
    token: { colorBgContainer, borderRadiusLG },
  } = theme.useToken();

  const selectedKeys = useMemo((): string[] => {
    if (location.pathname.startsWith('/calendar')) {
      return ['/calendar'];
    }

    const matched = menuItems.find((item) => {
      if (!item || typeof item !== 'object' || !('key' in item)) {
        return false;
      }
      const key = String(item.key);
      if (key === '/') {
        return location.pathname === '/';
      }
      return location.pathname.startsWith(key);
    });

    if (matched && typeof matched === 'object' && 'key' in matched) {
      return [String(matched.key)];
    }
    return ['/'];
  }, [location.pathname]);

  const handleMenuClick: MenuProps['onClick'] = (info): void => {
    navigate(info.key);
  };

  return (
    <Layout className="min-h-screen">
      <Sider collapsible collapsed={collapsed} onCollapse={setCollapsed}>
        <div className="flex h-16 items-center justify-center px-3">
          <Typography.Title level={5} style={{ margin: 0, color: '#fff' }}>
            {collapsed ? '外贸' : '外贸工作台'}
          </Typography.Title>
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={selectedKeys}
          items={menuItems}
          onClick={handleMenuClick}
        />
      </Sider>
      <Layout>
        <Header
          className="flex items-center px-6"
          style={{ background: colorBgContainer }}
        >
          <Typography.Text type="secondary">外贸业务协作与管理</Typography.Text>
        </Header>
        <Content className="m-4">
          <div
            className="min-h-[calc(100vh-112px)] p-6"
            style={{
              background: colorBgContainer,
              borderRadius: borderRadiusLG,
            }}
          >
            <Outlet />
          </div>
        </Content>
      </Layout>
    </Layout>
  );
}
