import { useMemo, useState } from 'react';
import type { ReactElement } from 'react';
import { Layout, Menu, theme, Typography } from 'antd';
import type { MenuProps } from 'antd';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { SidebarIcon } from '@/components/ui/sidebar-icons';
import type { SidebarIconName } from '@/components/ui/sidebar-icons';

const { Header, Sider, Content } = Layout;

type MenuItem = Required<MenuProps>['items'][number];

interface NavigationItem {
  key: string;
  label: string;
  iconName: SidebarIconName;
}

const workspaceItems: NavigationItem[] = [
  { key: '/', iconName: 'dashboard', label: '工作台' },
  { key: '/checklists', iconName: 'check-square', label: '自查清单' },
  { key: '/prompt-templates', iconName: 'form', label: '提示词模板' },
  { key: '/supplier-assessments', iconName: 'shop', label: '供应商评估' },
  { key: '/calendar', iconName: 'calendar', label: '日程' },
  { key: '/table-assistant', iconName: 'table', label: '表格小助手' },
  { key: '/trade-news', iconName: 'news', label: '外贸资讯' },
];

const personalItems: NavigationItem[] = [
  { key: '/notebooks', iconName: 'book', label: '笔记本' },
  { key: '/todos', iconName: 'todo', label: '待办' },
];

const navigationItems: NavigationItem[] = [...workspaceItems, ...personalItems];

const toMenuItems = (items: NavigationItem[]): MenuItem[] =>
  items.map(({ key, iconName, label }) => ({
    key,
    icon: <SidebarIcon name={iconName} />,
    label,
  }));

const menuItems: MenuItem[] = [
  { type: 'group', label: '工作区', children: toMenuItems(workspaceItems) },
  { type: 'group', label: '个人', children: toMenuItems(personalItems) },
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

    const matched = navigationItems.find((item) => {
      if (item.key === '/') {
        return location.pathname === '/';
      }
      return location.pathname.startsWith(item.key);
    });

    return matched ? [matched.key] : ['/'];
  }, [location.pathname]);

  const handleMenuClick: MenuProps['onClick'] = (info): void => {
    navigate(info.key);
  };

  return (
    <Layout className="min-h-screen">
      <Sider
        className="apple-main-sidebar"
        theme="light"
        width={228}
        collapsedWidth={60}
        collapsible
        collapsed={collapsed}
        trigger={null}
      >
        <div className="apple-sidebar-brand">
          {!collapsed && (
            <Typography.Title level={5} className="apple-sidebar-title">
              外贸工作台
            </Typography.Title>
          )}
          <button
            type="button"
            className="apple-sidebar-collapse"
            aria-label={collapsed ? '展开侧边栏' : '收起侧边栏'}
            onClick={() => setCollapsed((value) => !value)}
          >
            <SidebarIcon name="panel" />
          </button>
        </div>
        <Menu
          className="apple-sidebar-menu"
          theme="light"
          mode="inline"
          selectedKeys={selectedKeys}
          items={menuItems}
          onClick={handleMenuClick}
        />
        <div className="apple-sidebar-footer">
          <button type="button" className="apple-sidebar-account" title="账户设置">
            <SidebarIcon name="settings" />
            {!collapsed && <span>账户设置</span>}
          </button>
        </div>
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
