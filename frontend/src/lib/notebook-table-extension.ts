import { mergeAttributes } from '@tiptap/core';
import {
  Table,
  TableCell,
  TableHeader,
  TableRow,
} from '@tiptap/extension-table';
import type { Node as ProseMirrorNode } from '@tiptap/pm/model';
import type { EditorState, Selection } from '@tiptap/pm/state';
import { CellSelection, isInTable } from '@tiptap/pm/tables';
import type { Editor } from '@tiptap/react';
import {
  applyNotebookTableBorderDom,
  NotebookTableView,
} from '@/lib/notebook-table-view';

export type NotebookTableBorderStyle = 'none' | 'thin' | 'thick';

export type NotebookTableBorderSide =
  | 'borderTop'
  | 'borderRight'
  | 'borderBottom'
  | 'borderLeft';

/** 表格边框预设（贴近 WPS「框线」菜单） */
export type NotebookTableBorderPreset =
  | 'none'
  | 'all'
  | 'outer'
  | 'thickOuter'
  | 'full'
  | 'bottom'
  | 'top'
  | 'left'
  | 'right';

export type NotebookTableBorderMode = 'grid' | 'outer' | 'thickOuter' | 'none';

export type NotebookTableInsertDirection =
  | 'rowBefore'
  | 'rowAfter'
  | 'colBefore'
  | 'colAfter';

const DEFAULT_BORDER: NotebookTableBorderStyle = 'thin';
const DEFAULT_MODE: NotebookTableBorderMode = 'grid';

function borderAttr(side: NotebookTableBorderSide, dataKey: string) {
  return {
    default: DEFAULT_BORDER,
    parseHTML: (element: HTMLElement): NotebookTableBorderStyle => {
      const raw = element.getAttribute(dataKey);
      if (raw === 'none' || raw === 'thin' || raw === 'thick') {
        return raw;
      }
      return DEFAULT_BORDER;
    },
    renderHTML: (attributes: Record<string, unknown>): Record<string, string> => {
      const value = attributes[side];
      const style: NotebookTableBorderStyle =
        value === 'none' || value === 'thin' || value === 'thick'
          ? value
          : DEFAULT_BORDER;
      return { [dataKey]: style };
    },
  };
}

function parseBorderMode(raw: string | null): NotebookTableBorderMode {
  if (
    raw === 'grid' ||
    raw === 'outer' ||
    raw === 'thickOuter' ||
    raw === 'none'
  ) {
    return raw;
  }
  return DEFAULT_MODE;
}

export const NotebookTable = Table.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      borderMode: {
        default: DEFAULT_MODE,
        parseHTML: (element: HTMLElement) =>
          parseBorderMode(element.getAttribute('data-border-mode')),
        renderHTML: (attributes: Record<string, unknown>) => {
          const mode = parseBorderMode(
            typeof attributes.borderMode === 'string'
              ? attributes.borderMode
              : null,
          );
          return { 'data-border-mode': mode };
        },
      },
      borderTop: borderAttr('borderTop', 'data-border-top'),
      borderRight: borderAttr('borderRight', 'data-border-right'),
      borderBottom: borderAttr('borderBottom', 'data-border-bottom'),
      borderLeft: borderAttr('borderLeft', 'data-border-left'),
    };
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'table',
      mergeAttributes(this.options.HTMLAttributes, HTMLAttributes, {
        class: 'notebook-editor-table',
      }),
      0,
    ];
  },
}).configure({
  resizable: true,
  View: NotebookTableView,
});

export const notebookTableExtensions = [
  NotebookTable,
  TableRow,
  TableHeader,
  TableCell,
];

export interface NotebookTableLocation {
  pos: number;
  node: ProseMirrorNode;
}

function isTableNode(node: ProseMirrorNode): boolean {
  return node.type.name === 'table' || node.type.spec.tableRole === 'table';
}

function findTableFromResolvedPos($pos: Selection['$from']): NotebookTableLocation | null {
  for (let depth = $pos.depth; depth > 0; depth -= 1) {
    const node = $pos.node(depth);
    if (isTableNode(node)) {
      return { pos: $pos.before(depth), node };
    }
  }
  return null;
}

/** 从当前选区（含单元格框选）定位所属表格 */
export function findTableInSelection(
  selection: Selection,
): NotebookTableLocation | null {
  if (selection instanceof CellSelection) {
    return findTableFromResolvedPos(selection.$anchorCell);
  }
  return findTableFromResolvedPos(selection.$from);
}

export function findTableInEditorState(
  state: EditorState,
  fallbackPos?: number | null,
): NotebookTableLocation | null {
  const fromSelection = findTableInSelection(state.selection);
  if (fromSelection) {
    return fromSelection;
  }
  if (typeof fallbackPos === 'number' && fallbackPos >= 0) {
    try {
      const node = state.doc.nodeAt(fallbackPos);
      if (node && isTableNode(node)) {
        return { pos: fallbackPos, node };
      }
    } catch {
      return null;
    }
  }
  return null;
}

export function isEditorInTable(editor: Editor | null): boolean {
  if (!editor) {
    return false;
  }
  if (editor.isActive('table')) {
    return true;
  }
  if (editor.state.selection instanceof CellSelection) {
    return true;
  }
  return isInTable(editor.state);
}

function buildBorderAttrs(
  _current: Record<string, unknown>,
  preset: NotebookTableBorderPreset,
): Record<string, string> | null {
  switch (preset) {
    case 'none':
      return {
        borderMode: 'none',
        borderTop: 'none',
        borderRight: 'none',
        borderBottom: 'none',
        borderLeft: 'none',
      };
    case 'all':
    case 'full':
      return {
        borderMode: 'grid',
        borderTop: 'thin',
        borderRight: 'thin',
        borderBottom: 'thin',
        borderLeft: 'thin',
      };
    case 'outer':
      return {
        borderMode: 'outer',
        borderTop: 'thin',
        borderRight: 'thin',
        borderBottom: 'thin',
        borderLeft: 'thin',
      };
    case 'thickOuter':
      return {
        borderMode: 'thickOuter',
        borderTop: 'thick',
        borderRight: 'thick',
        borderBottom: 'thick',
        borderLeft: 'thick',
      };
    case 'bottom':
      return {
        borderMode: 'grid',
        borderTop: 'none',
        borderRight: 'none',
        borderBottom: 'thin',
        borderLeft: 'none',
      };
    case 'top':
      return {
        borderMode: 'grid',
        borderTop: 'thin',
        borderRight: 'none',
        borderBottom: 'none',
        borderLeft: 'none',
      };
    case 'left':
      return {
        borderMode: 'grid',
        borderTop: 'none',
        borderRight: 'none',
        borderBottom: 'none',
        borderLeft: 'thin',
      };
    case 'right':
      return {
        borderMode: 'grid',
        borderTop: 'none',
        borderRight: 'thin',
        borderBottom: 'none',
        borderLeft: 'none',
      };
    default:
      return null;
  }
}

/**
 * 应用框线预设。框选单元格时 updateAttributes('table') 无效，需直接改 table 节点 attrs。
 * fallbackTablePos：打开菜单时缓存的表格位置，避免点击菜单抢焦点后选区丢失。
 */
export function applyTableBorderPreset(
  editor: Editor,
  preset: NotebookTableBorderPreset,
  fallbackTablePos?: number | null,
): boolean {
  const located = findTableInEditorState(editor.state, fallbackTablePos);
  if (!located) {
    return false;
  }

  const attrs = buildBorderAttrs(located.node.attrs as Record<string, unknown>, preset);
  if (!attrs) {
    return false;
  }

  const nextAttrs = {
    ...located.node.attrs,
    ...attrs,
  };
  const { tr } = editor.state;
  tr.setNodeMarkup(located.pos, undefined, nextAttrs);
  editor.view.dispatch(tr);

  // NotebookTableView.update 会同步 attrs；再兜底写一次 DOM
  const dom = editor.view.nodeDOM(located.pos);
  if (dom instanceof HTMLElement) {
    const tableEl =
      dom.tagName === 'TABLE'
        ? (dom as HTMLTableElement)
        : (dom.querySelector('table') as HTMLTableElement | null);
    if (tableEl) {
      applyNotebookTableBorderDom(tableEl, nextAttrs as Record<string, unknown>);
    }
  }
  return true;
}

export function insertTableLines(
  editor: Editor,
  direction: NotebookTableInsertDirection,
  count: number,
): boolean {
  const times = Math.min(50, Math.max(1, Math.floor(count)));
  if (!isEditorInTable(editor)) {
    return false;
  }

  for (let i = 0; i < times; i += 1) {
    const chain = editor.chain().focus();
    let ok = false;
    if (direction === 'rowBefore') {
      ok = chain.addRowBefore().run();
    } else if (direction === 'rowAfter') {
      ok = chain.addRowAfter().run();
    } else if (direction === 'colBefore') {
      ok = chain.addColumnBefore().run();
    } else {
      ok = chain.addColumnAfter().run();
    }
    if (!ok) {
      return i > 0;
    }
  }
  return true;
}
