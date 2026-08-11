import { useRef, useState, type ReactElement } from 'react';
import { Button, Divider, Popover, Tooltip, message } from 'antd';
import type { Editor } from '@tiptap/react';
import {
  applyTableBorderPreset,
  findTableInEditorState,
  isEditorInTable,
  type NotebookTableBorderPreset,
} from '@/lib/notebook-table-extension';

interface NotebookTableToolbarProps {
  editor: Editor | null;
  disabled?: boolean;
}

interface BorderMenuItem {
  preset: NotebookTableBorderPreset;
  label: string;
  shortcut: string;
  icon: ReactElement;
}

function BorderGlyph({
  variant,
}: {
  variant: 'none' | 'all' | 'outer' | 'thick' | 'bottom' | 'top' | 'left' | 'right';
}): ReactElement {
  const line = 'bg-slate-600';
  const dashed = 'border border-dashed border-slate-300';

  if (variant === 'none') {
    return (
      <span className={`relative inline-block h-4 w-4 ${dashed}`} aria-hidden>
        <span className="absolute left-1/2 top-[2px] bottom-[2px] w-px -translate-x-1/2 border-l border-dashed border-slate-300" />
        <span className="absolute top-1/2 left-[2px] right-[2px] h-px -translate-y-1/2 border-t border-dashed border-slate-300" />
      </span>
    );
  }

  if (variant === 'outer' || variant === 'thick') {
    return (
      <span
        className="relative inline-block h-4 w-4 bg-white"
        style={{ border: variant === 'thick' ? '2px solid #475569' : '1px solid #475569' }}
        aria-hidden
      >
        <span className="absolute left-1/2 top-[2px] bottom-[2px] w-px -translate-x-1/2 border-l border-dashed border-slate-300" />
        <span className="absolute top-1/2 left-[2px] right-[2px] h-px -translate-y-1/2 border-t border-dashed border-slate-300" />
      </span>
    );
  }

  if (variant === 'all') {
    return (
      <span className="relative inline-block h-4 w-4 border border-slate-600" aria-hidden>
        <span className={`absolute left-1/2 top-0 bottom-0 w-px -translate-x-1/2 ${line}`} />
        <span className={`absolute top-1/2 left-0 right-0 h-px -translate-y-1/2 ${line}`} />
      </span>
    );
  }

  return (
    <span className={`relative inline-block h-4 w-4 ${dashed}`} aria-hidden>
      {variant === 'top' ? (
        <span className={`absolute left-0 right-0 top-0 h-0.5 ${line}`} />
      ) : null}
      {variant === 'bottom' ? (
        <span className={`absolute left-0 right-0 bottom-0 h-0.5 ${line}`} />
      ) : null}
      {variant === 'left' ? (
        <span className={`absolute top-0 bottom-0 left-0 w-0.5 ${line}`} />
      ) : null}
      {variant === 'right' ? (
        <span className={`absolute top-0 bottom-0 right-0 w-0.5 ${line}`} />
      ) : null}
    </span>
  );
}

const BORDER_PRESETS: ReadonlyArray<BorderMenuItem | 'divider'> = [
  { preset: 'none', label: '无框线', shortcut: 'N', icon: <BorderGlyph variant="none" /> },
  { preset: 'all', label: '所有框线', shortcut: 'A', icon: <BorderGlyph variant="all" /> },
  { preset: 'outer', label: '外侧框线', shortcut: 'S', icon: <BorderGlyph variant="outer" /> },
  {
    preset: 'thickOuter',
    label: '粗匣框线',
    shortcut: 'T',
    icon: <BorderGlyph variant="thick" />,
  },
  { preset: 'full', label: '全表框线', shortcut: 'Q', icon: <BorderGlyph variant="all" /> },
  'divider',
  { preset: 'bottom', label: '下框线', shortcut: 'O', icon: <BorderGlyph variant="bottom" /> },
  { preset: 'top', label: '上框线', shortcut: 'P', icon: <BorderGlyph variant="top" /> },
  { preset: 'left', label: '左框线', shortcut: 'L', icon: <BorderGlyph variant="left" /> },
  { preset: 'right', label: '右框线', shortcut: 'R', icon: <BorderGlyph variant="right" /> },
];

function TianBorderIcon(): ReactElement {
  return (
    <span
      className="inline-block h-3.5 w-3.5 border border-slate-600"
      style={{
        backgroundImage:
          'linear-gradient(#475569,#475569),linear-gradient(#475569,#475569)',
        backgroundSize: '1px 100%,100% 1px',
        backgroundPosition: 'center,center',
        backgroundRepeat: 'no-repeat',
      }}
      aria-hidden
    />
  );
}

export function NotebookTableToolbar({
  editor,
  disabled = false,
}: NotebookTableToolbarProps): ReactElement {
  const [open, setOpen] = useState(false);
  const tablePosRef = useRef<number | null>(null);
  const inTable = isEditorInTable(editor);
  const tableDisabled = disabled || !inTable;

  const applyPreset = (preset: NotebookTableBorderPreset): void => {
    if (!editor) {
      return;
    }
    const ok = applyTableBorderPreset(editor, preset, tablePosRef.current);
    if (!ok) {
      message.warning('未找到表格，请先点击或框选表格后再设置框线');
      return;
    }
    setOpen(false);
  };

  const menu = (
    <div
      className="w-[168px] py-1"
      onMouseDown={(event) => {
        // 防止抢走编辑器焦点，导致框选选区丢失
        event.preventDefault();
      }}
    >
      <div className="px-2 pb-1 text-xs text-slate-400">边框</div>
      {BORDER_PRESETS.map((item, index) => {
        if (item === 'divider') {
          return <Divider key={`d-${index}`} className="!my-1" />;
        }
        return (
          <button
            key={item.preset}
            type="button"
            className="flex w-full items-center gap-2 px-2 py-1.5 text-left text-sm text-slate-700 hover:bg-slate-50"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => applyPreset(item.preset)}
          >
            {item.icon}
            <span>
              {item.label}
              <span className="text-slate-400">({item.shortcut})</span>
            </span>
          </button>
        );
      })}
    </div>
  );

  return (
    <Popover
      trigger="click"
      placement="bottomLeft"
      content={menu}
      open={tableDisabled ? false : open}
      onOpenChange={(next) => {
        if (tableDisabled) {
          return;
        }
        if (next && editor) {
          const located = findTableInEditorState(editor.state);
          tablePosRef.current = located?.pos ?? null;
        }
        setOpen(next);
      }}
    >
      <Tooltip title="框线">
        <Button
          type="text"
          size="small"
          disabled={tableDisabled}
          icon={<TianBorderIcon />}
          aria-label="框线"
          onMouseDown={(event) => {
            event.preventDefault();
          }}
        />
      </Tooltip>
    </Popover>
  );
}
