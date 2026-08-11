import { useEffect, useState, type ReactElement } from 'react';
import { Button, Divider, InputNumber } from 'antd';
import {
  CheckOutlined,
  DeleteColumnOutlined,
  DeleteOutlined,
  DeleteRowOutlined,
  InsertRowAboveOutlined,
  InsertRowBelowOutlined,
  InsertRowLeftOutlined,
  InsertRowRightOutlined,
} from '@ant-design/icons';
import type { Editor } from '@tiptap/react';
import {
  insertTableLines,
  type NotebookTableInsertDirection,
} from '@/lib/notebook-table-extension';

export interface NotebookTableContextMenuState {
  x: number;
  y: number;
}

interface NotebookTableContextMenuProps {
  editor: Editor | null;
  state: NotebookTableContextMenuState | null;
  onClose: () => void;
}

interface InsertRowConfig {
  direction: NotebookTableInsertDirection;
  label: string;
  shortcut: string;
  icon: ReactElement;
  canRun: (editor: Editor) => boolean;
}

const INSERT_ROWS: ReadonlyArray<InsertRowConfig> = [
  {
    direction: 'rowBefore',
    label: '在上方插入行',
    shortcut: 'A',
    icon: <InsertRowAboveOutlined />,
    canRun: (editor) => editor.can().addRowBefore(),
  },
  {
    direction: 'rowAfter',
    label: '在下方插入行',
    shortcut: 'B',
    icon: <InsertRowBelowOutlined />,
    canRun: (editor) => editor.can().addRowAfter(),
  },
  {
    direction: 'colBefore',
    label: '在左侧插入列',
    shortcut: 'L',
    icon: <InsertRowLeftOutlined />,
    canRun: (editor) => editor.can().addColumnBefore(),
  },
  {
    direction: 'colAfter',
    label: '在右侧插入列',
    shortcut: 'R',
    icon: <InsertRowRightOutlined />,
    canRun: (editor) => editor.can().addColumnAfter(),
  },
];

export function NotebookTableContextMenu({
  editor,
  state,
  onClose,
}: NotebookTableContextMenuProps): ReactElement | null {
  const [counts, setCounts] = useState<Record<NotebookTableInsertDirection, number>>({
    rowBefore: 1,
    rowAfter: 1,
    colBefore: 1,
    colAfter: 1,
  });

  useEffect(() => {
    if (!state) {
      return;
    }
    setCounts({
      rowBefore: 1,
      rowAfter: 1,
      colBefore: 1,
      colAfter: 1,
    });
  }, [state]);

  useEffect(() => {
    if (!state) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    const onMouseDown = (event: MouseEvent): void => {
      const target = event.target as HTMLElement | null;
      if (target?.closest('[data-notebook-table-ctx]')) {
        return;
      }
      onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onMouseDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onMouseDown);
    };
  }, [state, onClose]);

  if (!state || !editor) {
    return null;
  }

  const runInsert = (direction: NotebookTableInsertDirection): void => {
    const ok = insertTableLines(editor, direction, counts[direction]);
    if (ok) {
      onClose();
    }
  };

  const runDelete = (action: 'row' | 'column' | 'table'): void => {
    const chain = editor.chain().focus();
    if (action === 'row') {
      chain.deleteRow().run();
    } else if (action === 'column') {
      chain.deleteColumn().run();
    } else {
      chain.deleteTable().run();
    }
    onClose();
  };

  return (
    <div
      data-notebook-table-ctx
      className="fixed z-[1100] min-w-[280px] rounded-md border border-slate-200 bg-white py-1 shadow-lg"
      style={{ left: state.x, top: state.y }}
      role="menu"
    >
      {INSERT_ROWS.map((item) => {
        const disabled = !item.canRun(editor);
        return (
          <div
            key={item.direction}
            className={`flex items-center gap-2 px-2 py-1.5 ${
              disabled ? 'opacity-40' : 'hover:bg-slate-50'
            }`}
          >
            <span className="w-5 text-slate-500">{item.icon}</span>
            <span className="min-w-0 flex-1 text-sm text-slate-700">
              {item.label}
              <span className="text-slate-400">({item.shortcut})</span>
            </span>
            <InputNumber
              size="small"
              min={1}
              max={50}
              precision={0}
              disabled={disabled}
              value={counts[item.direction]}
              className="w-[64px]"
              onClick={(event) => event.stopPropagation()}
              onChange={(value) => {
                const next = typeof value === 'number' ? value : 1;
                setCounts((prev) => ({ ...prev, [item.direction]: next }));
              }}
            />
            <Button
              type="text"
              size="small"
              disabled={disabled}
              icon={<CheckOutlined />}
              title="确认插入"
              onClick={() => runInsert(item.direction)}
            />
          </div>
        );
      })}
      <Divider className="!my-1" />
      <button
        type="button"
        className="flex w-full items-center gap-2 px-2 py-1.5 text-left text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-40"
        disabled={!editor.can().deleteRow()}
        onClick={() => runDelete('row')}
      >
        <DeleteRowOutlined className="text-slate-500" />
        删除行
      </button>
      <button
        type="button"
        className="flex w-full items-center gap-2 px-2 py-1.5 text-left text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-40"
        disabled={!editor.can().deleteColumn()}
        onClick={() => runDelete('column')}
      >
        <DeleteColumnOutlined className="text-slate-500" />
        删除列
      </button>
      <button
        type="button"
        className="flex w-full items-center gap-2 px-2 py-1.5 text-left text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-40"
        disabled={!editor.can().deleteTable()}
        onClick={() => runDelete('table')}
      >
        <DeleteOutlined className="text-slate-500" />
        删除整表
      </button>
    </div>
  );
}
