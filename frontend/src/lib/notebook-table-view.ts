import type { Node as ProseMirrorNode } from '@tiptap/pm/model';
import type { EditorView, NodeView, ViewMutationRecord } from '@tiptap/pm/view';
import { TableView } from '@tiptap/extension-table';

type BorderStyle = 'none' | 'thin' | 'thick';
type BorderMode = 'grid' | 'outer' | 'thickOuter' | 'none';

function asBorderMode(value: unknown): BorderMode {
  if (
    value === 'grid' ||
    value === 'outer' ||
    value === 'thickOuter' ||
    value === 'none'
  ) {
    return value;
  }
  return 'grid';
}

function asBorderStyle(value: unknown): BorderStyle {
  if (value === 'none' || value === 'thin' || value === 'thick') {
    return value;
  }
  return 'thin';
}

/** 把 table 节点框线 attrs 写到真实 <table> DOM（官方 TableView 不会做这件事） */
export function applyNotebookTableBorderDom(
  table: HTMLTableElement,
  attrs: Record<string, unknown>,
): void {
  table.setAttribute('data-border-mode', asBorderMode(attrs.borderMode));
  table.setAttribute('data-border-top', asBorderStyle(attrs.borderTop));
  table.setAttribute('data-border-right', asBorderStyle(attrs.borderRight));
  table.setAttribute('data-border-bottom', asBorderStyle(attrs.borderBottom));
  table.setAttribute('data-border-left', asBorderStyle(attrs.borderLeft));
}

export class NotebookTableView extends TableView implements NodeView {
  constructor(
    node: ProseMirrorNode,
    cellMinWidth: number,
    view?: EditorView,
    HTMLAttributes: Record<string, unknown> = {},
  ) {
    super(node, cellMinWidth, view, HTMLAttributes);
    applyNotebookTableBorderDom(this.table, node.attrs as Record<string, unknown>);
  }

  update(node: ProseMirrorNode): boolean {
    const ok = super.update(node);
    if (!ok) {
      return false;
    }
    applyNotebookTableBorderDom(this.table, node.attrs as Record<string, unknown>);
    return true;
  }

  ignoreMutation(mutation: ViewMutationRecord): boolean {
    if (
      mutation.type === 'attributes' &&
      mutation.target === this.table &&
      typeof mutation.attributeName === 'string' &&
      mutation.attributeName.startsWith('data-border')
    ) {
      return true;
    }
    return super.ignoreMutation(mutation);
  }
}
