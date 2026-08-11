import { useEffect, useMemo, useState, type ReactElement } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button, Empty, Space, Spin, Typography, message } from 'antd';
import { ArrowLeftOutlined, FolderFilled, ReloadOutlined } from '@ant-design/icons';
import { NotebookGraphCanvas } from '@/components/business/NotebookGraphCanvas';
import { UNCATEGORIZED_FOLDER_COLOR, resolveFolderColor } from '@/lib/morandi-tag-colors';
import { notebookApi } from '@/services/notebook';
import type { NotebookGraphResult } from '@/types/api';

interface FolderLegendItem {
  key: string;
  name: string;
  color: string;
}

export function NotebookGraphPage(): ReactElement {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const focusId = searchParams.get('focus');
  const [loading, setLoading] = useState(true);
  const [graph, setGraph] = useState<NotebookGraphResult>({ nodes: [], edges: [] });

  const loadGraph = async (): Promise<void> => {
    setLoading(true);
    try {
      const data = await notebookApi.getGraph();
      setGraph(data);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : '加载图谱失败';
      message.error(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadGraph();
  }, []);

  const folderLegend = useMemo((): FolderLegendItem[] => {
    const map = new Map<string, FolderLegendItem>();
    let hasUncategorized = false;
    for (const node of graph.nodes) {
      if (!node.folderId) {
        hasUncategorized = true;
        continue;
      }
      if (!map.has(node.folderId)) {
        map.set(node.folderId, {
          key: node.folderId,
          name: node.folderName ?? '未命名分类',
          color: resolveFolderColor(node.folderColor),
        });
      }
    }
    const items = Array.from(map.values()).sort((a, b) =>
      a.name.localeCompare(b.name, 'zh-CN'),
    );
    if (hasUncategorized) {
      items.push({
        key: 'uncategorized',
        name: '未分类',
        color: UNCATEGORIZED_FOLDER_COLOR,
      });
    }
    return items;
  }, [graph.nodes]);

  return (
    <div className="-m-6 flex h-[calc(100vh-112px)] min-h-[520px] flex-col overflow-hidden rounded-[inherit] bg-white">
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
        <Space>
          <Button
            type="text"
            icon={<ArrowLeftOutlined />}
            onClick={() => navigate('/notebooks')}
          >
            返回笔记本
          </Button>
          <Typography.Title level={5} className="!mb-0">
            笔记图谱
          </Typography.Title>
        </Space>
        <Space>
          <Typography.Text type="secondary" className="text-xs">
            {graph.nodes.length} 笔记 · {graph.edges.length} 链接 · 滚轮缩放 · 拖空白平移 ·
            拖节点固定位置
          </Typography.Text>
          <Button icon={<ReloadOutlined />} onClick={() => void loadGraph()}>
            刷新
          </Button>
        </Space>
      </div>

      {folderLegend.length > 0 ? (
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 px-4 py-2">
          <Typography.Text type="secondary" className="text-xs">
            分类图例
          </Typography.Text>
          {folderLegend.map((item) => (
            <span key={item.key} className="inline-flex items-center gap-1.5 text-xs text-slate-600">
              <FolderFilled style={{ color: item.color, fontSize: 14 }} />
              {item.name}
            </span>
          ))}
        </div>
      ) : null}

      <div className="min-h-0 flex-1 p-3">
        {loading ? (
          <div className="flex h-full items-center justify-center">
            <Spin tip="加载图谱…" />
          </div>
        ) : graph.nodes.length === 0 ? (
          <div className="flex h-full items-center justify-center">
            <Empty description="暂无笔记，先去创建几篇吧" />
          </div>
        ) : (
          <NotebookGraphCanvas
            nodes={graph.nodes}
            edges={graph.edges}
            focusId={focusId}
            onSelectNode={(id) => navigate(`/notebooks?id=${id}`)}
          />
        )}
      </div>
    </div>
  );
}
