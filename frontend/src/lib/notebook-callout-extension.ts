import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';
import { NotebookCalloutNodeView } from '@/components/business/NotebookCalloutNodeView';

/** 高亮块类型（固定枚举，不做自由配色） */
export type NotebookCalloutVariant = 'info' | 'tip' | 'warning' | 'danger' | 'note';

export const NOTEBOOK_CALLOUT_VARIANTS: ReadonlyArray<{
  value: NotebookCalloutVariant;
  label: string;
}> = [
  { value: 'info', label: '提示' },
  { value: 'tip', label: '建议' },
  { value: 'warning', label: '注意' },
  { value: 'danger', label: '风险' },
  { value: 'note', label: '备注' },
];

export const NOTEBOOK_CALLOUT_DEFAULT_VARIANT: NotebookCalloutVariant = 'info';

const CALLOUT_VARIANT_SET = new Set<string>(
  NOTEBOOK_CALLOUT_VARIANTS.map((item) => item.value),
);

export function normalizeCalloutVariant(value: unknown): NotebookCalloutVariant {
  if (typeof value === 'string' && CALLOUT_VARIANT_SET.has(value)) {
    return value as NotebookCalloutVariant;
  }
  return NOTEBOOK_CALLOUT_DEFAULT_VARIANT;
}

function normalizeTitle(value: unknown): string {
  if (typeof value !== 'string') {
    return '';
  }
  return value.trim().slice(0, 100);
}

function normalizeCollapsed(value: unknown): boolean {
  return value === true || value === 'true';
}

export interface NotebookCalloutAttrs {
  variant: NotebookCalloutVariant;
  title: string;
  collapsed: boolean;
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    notebookCallout: {
      insertCallout: (attrs?: Partial<NotebookCalloutAttrs>) => ReturnType;
      toggleCallout: (attrs?: Partial<NotebookCalloutAttrs>) => ReturnType;
      setCalloutVariant: (variant: NotebookCalloutVariant) => ReturnType;
      setCalloutTitle: (title: string) => ReturnType;
      toggleCalloutCollapsed: () => ReturnType;
      liftCallout: () => ReturnType;
    };
  }
}

export interface NotebookCalloutOptions {
  HTMLAttributes: Record<string, unknown>;
}

export const NotebookCallout = Node.create<NotebookCalloutOptions>({
  name: 'callout',
  group: 'block',
  content: '(paragraph | heading | bulletList | orderedList | taskList)+',
  defining: true,
  draggable: true,
  selectable: true,

  addOptions() {
    return {
      HTMLAttributes: {},
    };
  },

  addAttributes() {
    return {
      variant: {
        default: NOTEBOOK_CALLOUT_DEFAULT_VARIANT,
        parseHTML: (element) =>
          normalizeCalloutVariant(element.getAttribute('data-variant')),
        renderHTML: (attributes) => ({
          'data-variant': normalizeCalloutVariant(attributes.variant),
        }),
      },
      title: {
        default: '',
        parseHTML: (element) => normalizeTitle(element.getAttribute('data-title')),
        renderHTML: (attributes) => {
          const title = normalizeTitle(attributes.title);
          if (!title) {
            return {};
          }
          return { 'data-title': title };
        },
      },
      collapsed: {
        default: false,
        parseHTML: (element) =>
          normalizeCollapsed(element.getAttribute('data-collapsed')),
        renderHTML: (attributes) => ({
          'data-collapsed': normalizeCollapsed(attributes.collapsed) ? 'true' : 'false',
        }),
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'div[data-callout]',
        getAttrs: (element) => {
          if (typeof element === 'string') {
            return false;
          }
          return {
            variant: normalizeCalloutVariant(element.getAttribute('data-variant')),
            title: normalizeTitle(element.getAttribute('data-title')),
            collapsed: normalizeCollapsed(element.getAttribute('data-collapsed')),
          };
        },
      },
    ];
  },

  renderHTML({ node, HTMLAttributes }) {
    const variant = normalizeCalloutVariant(node.attrs.variant);
    const title = normalizeTitle(node.attrs.title);
    const collapsed = normalizeCollapsed(node.attrs.collapsed);
    return [
      'div',
      mergeAttributes(this.options.HTMLAttributes, HTMLAttributes, {
        'data-callout': 'true',
        'data-variant': variant,
        'data-collapsed': collapsed ? 'true' : 'false',
        ...(title ? { 'data-title': title } : {}),
        class: 'notebook-callout',
      }),
      0,
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(NotebookCalloutNodeView);
  },

  addCommands() {
    const defaultAttrs = (): NotebookCalloutAttrs => ({
      variant: NOTEBOOK_CALLOUT_DEFAULT_VARIANT,
      title: '',
      collapsed: false,
    });

    const insertPayload = (attrs: Partial<NotebookCalloutAttrs>) => ({
      type: this.name,
      attrs: { ...defaultAttrs(), ...attrs },
      content: [{ type: 'paragraph' }],
    });

    return {
      insertCallout:
        (attrs) =>
        ({ editor, chain }) => {
          if (editor.isActive('callout')) {
            return false;
          }
          const merged = { ...defaultAttrs(), ...attrs };
          merged.variant = normalizeCalloutVariant(merged.variant);
          merged.title = normalizeTitle(merged.title);
          merged.collapsed = normalizeCollapsed(merged.collapsed);
          const wrapped = editor
            .chain()
            .focus()
            .wrapIn(this.name, merged)
            .run();
          if (wrapped) {
            return true;
          }
          return chain().insertContent(insertPayload(merged)).focus().run();
        },

      toggleCallout:
        (attrs) =>
        ({ editor, chain, commands }) => {
          if (editor.isActive('callout')) {
            return commands.lift(this.name);
          }
          const merged = { ...defaultAttrs(), ...attrs };
          merged.variant = normalizeCalloutVariant(merged.variant);
          const wrapped = editor
            .chain()
            .focus()
            .wrapIn(this.name, merged)
            .run();
          if (wrapped) {
            return true;
          }
          return chain().insertContent(insertPayload(merged)).focus().run();
        },

      setCalloutVariant:
        (variant) =>
        ({ commands }) => {
          return commands.updateAttributes(this.name, {
            variant: normalizeCalloutVariant(variant),
          });
        },

      setCalloutTitle:
        (title) =>
        ({ commands }) => {
          return commands.updateAttributes(this.name, {
            title: normalizeTitle(title),
          });
        },

      toggleCalloutCollapsed:
        () =>
        ({ editor, commands }) => {
          if (!editor.isActive('callout')) {
            return false;
          }
          const current = editor.getAttributes('callout').collapsed;
          return commands.updateAttributes(this.name, {
            collapsed: !normalizeCollapsed(current),
          });
        },

      liftCallout:
        () =>
        ({ commands }) => {
          return commands.lift(this.name);
        },
    };
  },

  addKeyboardShortcuts() {
    return {
      Backspace: ({ editor }) => {
        const { state } = editor;
        const { empty, $from } = state.selection;
        if (!empty || $from.parent.type.name !== 'paragraph') {
          return false;
        }
        if ($from.parentOffset !== 0 || $from.parent.textContent.length > 0) {
          return false;
        }

        let calloutDepth = -1;
        for (let depth = $from.depth; depth > 0; depth -= 1) {
          if ($from.node(depth).type.name === this.name) {
            calloutDepth = depth;
            break;
          }
        }
        if (calloutDepth < 0) {
          return false;
        }

        const calloutNode = $from.node(calloutDepth);
        const indexInCallout = $from.index(calloutDepth);
        if (indexInCallout !== 0) {
          return false;
        }

        if (calloutNode.childCount === 1) {
          return editor.commands.liftCallout();
        }

        return false;
      },
    };
  },
});

export function isActiveInCallout(editor: { isActive: (name: string) => boolean }): boolean {
  return editor.isActive('callout');
}

export function getActiveCalloutVariant(editor: {
  getAttributes: (name: string) => Record<string, unknown>;
  isActive: (name: string) => boolean;
}): NotebookCalloutVariant {
  if (!editor.isActive('callout')) {
    return NOTEBOOK_CALLOUT_DEFAULT_VARIANT;
  }
  return normalizeCalloutVariant(editor.getAttributes('callout').variant);
}

export function getActiveCalloutTitle(editor: {
  getAttributes: (name: string) => Record<string, unknown>;
  isActive: (name: string) => boolean;
}): string {
  if (!editor.isActive('callout')) {
    return '';
  }
  return normalizeTitle(editor.getAttributes('callout').title);
}

export function getActiveCalloutCollapsed(editor: {
  getAttributes: (name: string) => Record<string, unknown>;
  isActive: (name: string) => boolean;
}): boolean {
  if (!editor.isActive('callout')) {
    return false;
  }
  return normalizeCollapsed(editor.getAttributes('callout').collapsed);
}
