import { useCallback, type DragEvent, type ReactElement } from 'react';
import { NodeSelection } from '@tiptap/pm/state';
import { NodeViewContent, NodeViewWrapper, type NodeViewProps } from '@tiptap/react';
import {
  NOTEBOOK_CALLOUT_VARIANTS,
  type NotebookCalloutVariant,
} from '@/lib/notebook-callout-extension';

function variantLabel(variant: NotebookCalloutVariant): string {
  return NOTEBOOK_CALLOUT_VARIANTS.find((item) => item.value === variant)?.label ?? '提示';
}

export function NotebookCalloutNodeView({
  node,
  editor,
  getPos,
  updateAttributes,
  selected,
}: NodeViewProps): ReactElement {
  const variant = (node.attrs.variant as NotebookCalloutVariant) ?? 'info';
  const title = typeof node.attrs.title === 'string' ? node.attrs.title : '';
  const collapsed = node.attrs.collapsed === true;

  const onTitleChange = useCallback(
    (value: string) => {
      updateAttributes({ title: value.slice(0, 100) });
    },
    [updateAttributes],
  );

  const onToggleCollapsed = useCallback(() => {
    updateAttributes({ collapsed: !collapsed });
  }, [collapsed, updateAttributes]);

  const onDragStart = useCallback(
    (event: DragEvent<HTMLButtonElement>) => {
      event.stopPropagation();
      const pos = getPos();
      if (typeof pos !== 'number') {
        return;
      }
      const { view } = editor;
      const tr = view.state.tr.setSelection(NodeSelection.create(view.state.doc, pos));
      view.dispatch(tr);
    },
    [editor, getPos],
  );

  return (
    <NodeViewWrapper
      as="div"
      className={`notebook-callout notebook-callout-view${selected ? ' is-selected' : ''}`}
      data-variant={variant}
      data-collapsed={collapsed ? 'true' : 'false'}
      data-callout="true"
    >
      <div className="notebook-callout-header" contentEditable={false}>
        <button
          type="button"
          className="notebook-callout-drag"
          title="拖动以移动高亮块"
          draggable
          onDragStart={onDragStart}
          aria-label="拖动高亮块"
        >
          ⋮⋮
        </button>
        <button
          type="button"
          className="notebook-callout-toggle"
          title={collapsed ? '展开' : '折叠'}
          onClick={onToggleCollapsed}
          aria-expanded={!collapsed}
        >
          {collapsed ? '▸' : '▾'}
        </button>
        <input
          type="text"
          className="notebook-callout-title-input"
          value={title}
          maxLength={100}
          placeholder={variantLabel(variant)}
          onChange={(event) => onTitleChange(event.target.value)}
        />
      </div>
      <NodeViewContent
        as="div"
        className={`notebook-callout-body${collapsed ? ' is-collapsed' : ''}`}
      />
    </NodeViewWrapper>
  );
}
