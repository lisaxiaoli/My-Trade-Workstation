import type { ReactElement } from 'react';
import { Empty, Spin, Typography } from 'antd';
import dayjs from 'dayjs';
import type { NotebookBacklinkItem } from '@/types/api';

interface NotebookBacklinksProps {
  items: NotebookBacklinkItem[];
  loading: boolean;
  onOpen: (id: string) => void;
}

export function NotebookBacklinks({
  items,
  loading,
  onOpen,
}: NotebookBacklinksProps): ReactElement {
  return (
    <div className="max-h-[220px] shrink-0 overflow-y-auto border-t border-slate-200 px-4 py-3">
      <Typography.Text type="secondary" className="text-xs font-medium tracking-wide">
        反向链接
      </Typography.Text>
      {loading ? (
        <div className="flex justify-center py-4">
          <Spin size="small" />
        </div>
      ) : items.length === 0 ? (
        <Empty
          className="!my-2"
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description="暂无其他笔记链到本文"
        />
      ) : (
        <ul className="mt-2 space-y-1.5">
          {items.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                className="w-full rounded-md px-2 py-1.5 text-left hover:bg-slate-50"
                onClick={() => onOpen(item.id)}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-sm font-medium text-slate-800">
                    {item.title}
                  </span>
                  <span className="shrink-0 text-xs text-slate-400">
                    {dayjs(item.updatedAt).format('MM-DD HH:mm')}
                  </span>
                </div>
                {item.snippetParts.length > 0 || item.snippet ? (
                  <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">
                    {item.snippetParts.length > 0
                      ? item.snippetParts.map((part, index) =>
                          part.highlight ? (
                            <mark
                              key={`${item.id}-${index}`}
                              className="rounded-sm bg-amber-100 px-0.5 text-amber-900"
                            >
                              {part.text}
                            </mark>
                          ) : (
                            <span key={`${item.id}-${index}`}>{part.text}</span>
                          ),
                        )
                      : item.snippet}
                  </p>
                ) : null}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
