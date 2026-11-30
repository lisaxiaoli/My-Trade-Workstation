import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useState,
  type ReactElement,
} from 'react';
import { Spin } from 'antd';
import { notebookApi } from '@/services/notebook';

export interface NotebookLinkSuggestionItem {
  id: string;
  title: string;
  notebookId: string;
  notebookTitle: string;
  headingId?: string;
  headingTitle?: string;
  level?: number;
  kind: 'create' | 'notebook' | 'heading';
  isCreate?: boolean;
}

export interface NotebookLinkSuggestionListRef {
  onKeyDown: (props: { event: KeyboardEvent }) => boolean;
}

interface NotebookLinkSuggestionListProps {
  items: NotebookLinkSuggestionItem[];
  command: (item: NotebookLinkSuggestionItem) => void;
}

export const NotebookLinkSuggestionList = forwardRef<
  NotebookLinkSuggestionListRef,
  NotebookLinkSuggestionListProps
>(function NotebookLinkSuggestionList(
  { items, command },
  ref,
): ReactElement {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [activeNotebook, setActiveNotebook] = useState<NotebookLinkSuggestionItem | null>(null);
  const [headingItems, setHeadingItems] = useState<NotebookLinkSuggestionItem[]>([]);
  const [loadingHeadings, setLoadingHeadings] = useState(false);

  useEffect(() => {
    setSelectedIndex(0);
    setActiveNotebook(null);
    setHeadingItems([]);
  }, [items]);

  const visibleItems = useMemo(() => {
    if (!activeNotebook) {
      return items;
    }
    return [
      {
        ...activeNotebook,
        id: `${activeNotebook.notebookId}:all`,
        title: activeNotebook.notebookTitle,
        kind: 'notebook' as const,
      },
      ...headingItems,
    ];
  }, [activeNotebook, headingItems, items]);

  const enterNotebook = async (item: NotebookLinkSuggestionItem): Promise<void> => {
    setActiveNotebook(item);
    setSelectedIndex(0);
    setLoadingHeadings(true);
    try {
      const result = await notebookApi.getHeadings(item.notebookId);
      setHeadingItems(
        result.items.map((heading) => ({
          id: `${item.notebookId}:${heading.id}`,
          notebookId: item.notebookId,
          notebookTitle: item.notebookTitle,
          title: heading.title,
          headingId: heading.id,
          headingTitle: heading.title,
          level: heading.level,
          kind: 'heading',
        })),
      );
    } finally {
      setLoadingHeadings(false);
    }
  };

  useImperativeHandle(ref, () => ({
    onKeyDown: ({ event }): boolean => {
      if (activeNotebook && (event.key === 'Backspace' || event.key === 'ArrowLeft')) {
        setActiveNotebook(null);
        setHeadingItems([]);
        setSelectedIndex(0);
        return true;
      }
      if (event.key === 'ArrowUp') {
        setSelectedIndex(
          (value) =>
            (value + visibleItems.length - 1) % Math.max(visibleItems.length, 1),
        );
        return true;
      }
      if (event.key === 'ArrowDown') {
        setSelectedIndex((value) => (value + 1) % Math.max(visibleItems.length, 1));
        return true;
      }
      if (event.key === 'Enter') {
        const item = visibleItems[selectedIndex];
        if (item) {
          if (!activeNotebook && item.kind === 'notebook') {
            void enterNotebook(item);
          } else {
            command(item);
          }
        }
        return true;
      }
      return false;
    },
  }), [activeNotebook, command, selectedIndex, visibleItems]);

  if (!activeNotebook && items.length === 0) {
    return (
      <div className="min-w-[240px] rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-400 shadow-md">
        输入标题以创建新笔记链接
      </div>
    );
  }

  return (
    <div className="min-w-[280px] overflow-hidden rounded-md border border-slate-200 bg-white py-1 shadow-md">
      {activeNotebook ? (
        <div className="border-b border-slate-100 px-3 py-2 text-xs text-slate-500">
          <button
            type="button"
            className="mr-2 text-slate-400 hover:text-slate-600"
            onClick={() => {
              setActiveNotebook(null);
              setHeadingItems([]);
              setSelectedIndex(0);
            }}
          >
            返回
          </button>
          选择标题：<span className="font-medium text-slate-700">{activeNotebook.title}</span>
        </div>
      ) : null}
      {loadingHeadings ? (
        <div className="flex items-center justify-center gap-2 px-3 py-4 text-sm text-slate-500">
          <Spin size="small" />
          加载标题中…
        </div>
      ) : null}
      {!loadingHeadings &&
        visibleItems.map((item, index) => (
        <button
          key={item.id}
          type="button"
          className={`block w-full truncate px-3 py-1.5 text-left text-sm ${
            index === selectedIndex
              ? 'bg-slate-100 text-slate-900'
              : 'text-slate-700 hover:bg-slate-50'
          }`}
          onClick={() => {
            if (!activeNotebook && item.kind === 'notebook') {
              void enterNotebook(item);
              return;
            }
            command(item);
          }}
        >
          {item.isCreate ? (
            <span>
              创建「<span className="font-medium text-amber-700">{item.title}</span>」
            </span>
          ) : item.kind === 'heading' ? (
            <span
              className="block"
              style={{ paddingLeft: `${Math.max((item.level ?? 1) - 1, 0) * 12}px` }}
            >
              <span className="mr-2 text-xs text-slate-400">H{item.level ?? 1}</span>
              <span className="text-slate-700">{item.headingTitle ?? item.title}</span>
            </span>
          ) : activeNotebook ? (
            <span className="font-medium text-slate-800">链接整篇笔记</span>
          ) : (
            item.title
          )}
        </button>
        ))}
    </div>
  );
});
