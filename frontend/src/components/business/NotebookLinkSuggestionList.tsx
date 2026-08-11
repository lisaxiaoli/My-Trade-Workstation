import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useState,
  type ReactElement,
} from 'react';

export interface NotebookLinkSuggestionItem {
  id: string;
  title: string;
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

  useEffect(() => {
    setSelectedIndex(0);
  }, [items]);

  useImperativeHandle(ref, () => ({
    onKeyDown: ({ event }): boolean => {
      if (event.key === 'ArrowUp') {
        setSelectedIndex((value) => (value + items.length - 1) % Math.max(items.length, 1));
        return true;
      }
      if (event.key === 'ArrowDown') {
        setSelectedIndex((value) => (value + 1) % Math.max(items.length, 1));
        return true;
      }
      if (event.key === 'Enter') {
        const item = items[selectedIndex];
        if (item) {
          command(item);
        }
        return true;
      }
      return false;
    },
  }));

  if (items.length === 0) {
    return (
      <div className="min-w-[240px] rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-400 shadow-md">
        输入标题以创建新笔记链接
      </div>
    );
  }

  return (
    <div className="min-w-[240px] overflow-hidden rounded-md border border-slate-200 bg-white py-1 shadow-md">
      {items.map((item, index) => (
        <button
          key={item.id}
          type="button"
          className={`block w-full truncate px-3 py-1.5 text-left text-sm ${
            index === selectedIndex
              ? 'bg-slate-100 text-slate-900'
              : 'text-slate-700 hover:bg-slate-50'
          }`}
          onClick={() => command(item)}
        >
          {item.isCreate ? (
            <span>
              创建「<span className="font-medium text-amber-700">{item.title}</span>」
            </span>
          ) : (
            item.title
          )}
        </button>
      ))}
    </div>
  );
});
