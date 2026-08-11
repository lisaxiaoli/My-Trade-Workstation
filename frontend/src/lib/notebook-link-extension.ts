import { Node, mergeAttributes } from '@tiptap/core';
import { PluginKey } from '@tiptap/pm/state';
import { ReactRenderer } from '@tiptap/react';
import Suggestion, { type SuggestionOptions } from '@tiptap/suggestion';
import tippy, { type Instance as TippyInstance, type Props as TippyProps } from 'tippy.js';
import {
  NotebookLinkSuggestionList,
  type NotebookLinkSuggestionItem,
  type NotebookLinkSuggestionListRef,
} from '@/components/business/NotebookLinkSuggestionList';
import { notebookApi } from '@/services/notebook';

export interface NotebookLinkAttrs {
  notebookId: string | null;
  title: string;
  pending?: boolean;
  broken?: boolean;
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    notebookLink: {
      insertNotebookLink: (attrs: NotebookLinkAttrs) => ReturnType;
    };
  }
}

export interface NotebookLinkOptions {
  HTMLAttributes: Record<string, unknown>;
  excludeNotebookId: string;
  suggestion: Omit<SuggestionOptions<NotebookLinkSuggestionItem>, 'editor'>;
}

const notebookLinkSuggestionKey = new PluginKey('notebookLinkSuggestion');

function linkClassName(pending: boolean, broken: boolean): string {
  if (broken) {
    return 'notebook-wiki-link is-broken';
  }
  if (pending) {
    return 'notebook-wiki-link is-pending';
  }
  return 'notebook-wiki-link';
}

function linkTooltip(title: string, pending: boolean, broken: boolean): string {
  if (broken) {
    return '目标笔记已删除';
  }
  if (pending) {
    return `点击创建笔记「${title}」`;
  }
  return `打开笔记：${title}`;
}

export const NotebookLink = Node.create<NotebookLinkOptions>({
  name: 'notebookLink',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,

  addOptions() {
    return {
      HTMLAttributes: {},
      excludeNotebookId: '',
      suggestion: {
        char: '[[',
        allowSpaces: true,
        pluginKey: notebookLinkSuggestionKey,
        command: ({ editor, range, props }) => {
          const attrs: NotebookLinkAttrs = props.isCreate
            ? {
                notebookId: null,
                title: props.title,
                pending: true,
                broken: false,
              }
            : {
                notebookId: props.id,
                title: props.title,
                pending: false,
                broken: false,
              };
          editor
            .chain()
            .focus()
            .insertContentAt(range, [
              {
                type: 'notebookLink',
                attrs,
              },
              {
                type: 'text',
                text: ' ',
              },
            ])
            .run();
        },
        allow: ({ state, range }) => {
          const $from = state.doc.resolve(range.from);
          const type = state.schema.nodes.notebookLink;
          if (!type) {
            return false;
          }
          return !!$from.parent.type.contentMatch.matchType(type);
        },
      },
    };
  },

  addAttributes() {
    return {
      notebookId: {
        default: null,
        parseHTML: (element) => element.getAttribute('data-notebook-id'),
        renderHTML: (attributes) => {
          if (!attributes.notebookId) {
            return {};
          }
          return { 'data-notebook-id': attributes.notebookId as string };
        },
      },
      title: {
        default: '',
        parseHTML: (element) => element.getAttribute('data-title') ?? '',
        renderHTML: (attributes) => ({
          'data-title': (attributes.title as string) || '',
        }),
      },
      pending: {
        default: false,
        parseHTML: (element) => element.getAttribute('data-pending') === 'true',
        renderHTML: (attributes) => ({
          'data-pending': attributes.pending ? 'true' : 'false',
        }),
      },
      broken: {
        default: false,
        parseHTML: (element) => element.getAttribute('data-broken') === 'true',
        renderHTML: (attributes) => ({
          'data-broken': attributes.broken ? 'true' : 'false',
        }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'span[data-notebook-link]' }];
  },

  renderHTML({ node, HTMLAttributes }) {
    const title =
      typeof node.attrs.title === 'string' && node.attrs.title.trim()
        ? node.attrs.title.trim()
        : '未命名';
    const pending = node.attrs.pending === true || !node.attrs.notebookId;
    const broken = node.attrs.broken === true && !pending;
    return [
      'span',
      mergeAttributes(this.options.HTMLAttributes, HTMLAttributes, {
        'data-notebook-link': '',
        class: linkClassName(pending, broken),
        title: linkTooltip(title, pending, broken),
      }),
      title,
    ];
  },

  addCommands() {
    return {
      insertNotebookLink:
        (attrs) =>
        ({ commands }) =>
          commands.insertContent({
            type: this.name,
            attrs,
          }),
    };
  },

  addProseMirrorPlugins() {
    const excludeNotebookId = this.options.excludeNotebookId;
    return [
      Suggestion({
        editor: this.editor,
        ...this.options.suggestion,
        items: async ({ query }) => {
          const keyword = query.trim();
          const result = await notebookApi.list({
            keyword: keyword || undefined,
            page: 1,
            pageSize: 8,
          });
          const items: NotebookLinkSuggestionItem[] = result.items
            .filter((item) => item.id !== excludeNotebookId)
            .map((item) => ({ id: item.id, title: item.title }));

          if (keyword) {
            const exact = items.some(
              (item) => item.title.trim().toLowerCase() === keyword.toLowerCase(),
            );
            if (!exact) {
              items.push({
                id: `create:${keyword}`,
                title: keyword,
                isCreate: true,
              });
            }
          }

          return items;
        },
        render: () => {
          let component: ReactRenderer<NotebookLinkSuggestionListRef> | null = null;
          let popup: TippyInstance[] | null = null;

          return {
            onStart: (props) => {
              component = new ReactRenderer(NotebookLinkSuggestionList, {
                props,
                editor: props.editor,
              });

              if (!props.clientRect) {
                return;
              }

              popup = tippy('body', {
                getReferenceClientRect: props.clientRect as TippyProps['getReferenceClientRect'],
                appendTo: () => document.body,
                content: component.element,
                showOnCreate: true,
                interactive: true,
                trigger: 'manual',
                placement: 'bottom-start',
                theme: 'notebook-link',
                arrow: false,
                maxWidth: 'none',
              });
            },
            onUpdate: (props) => {
              component?.updateProps(props);
              if (!popup?.[0] || !props.clientRect) {
                return;
              }
              popup[0].setProps({
                getReferenceClientRect: props.clientRect as TippyProps['getReferenceClientRect'],
              });
            },
            onKeyDown: (props) => {
              if (props.event.key === 'Escape') {
                popup?.[0]?.hide();
                return true;
              }
              return component?.ref?.onKeyDown(props) ?? false;
            },
            onExit: () => {
              popup?.[0]?.destroy();
              popup = null;
              component?.destroy();
              component = null;
            },
          };
        },
      }),
    ];
  },
});
