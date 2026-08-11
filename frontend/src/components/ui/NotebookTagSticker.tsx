import type { ReactElement } from 'react';
import { resolveTagColor } from '@/lib/morandi-tag-colors';

interface NotebookTagStickerProps {
  color: string;
  title?: string;
  className?: string;
  /** edge：列表卡片左缘凸出；nav：侧栏小书签 */
  variant?: 'edge' | 'nav';
}

/** 列表 / 侧栏用索引贴 */
export function NotebookTagSticker({
  color,
  title,
  className = '',
  variant = 'nav',
}: NotebookTagStickerProps): ReactElement {
  const fill = resolveTagColor(color);

  if (variant === 'edge') {
    return (
      <span
        title={title}
        className={`notebook-tag-sticker-edge ${className}`}
        style={{
          backgroundColor: fill,
          clipPath: 'polygon(0 0, 100% 0, 100% 100%, 0 100%, 28% 50%)',
        }}
      />
    );
  }

  return (
    <span
      title={title}
      className={`inline-block h-4 w-3 shrink-0 shadow-sm ${className}`}
      style={{
        backgroundColor: fill,
        clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 78%, 0 100%)',
      }}
    />
  );
}
