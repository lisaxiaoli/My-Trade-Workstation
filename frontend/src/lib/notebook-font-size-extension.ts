import { Extension } from '@tiptap/core';

export interface NotebookFontSizeOptions {
  types: string[];
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    fontSize: {
      setFontSize: (fontSize: string) => ReturnType;
      unsetFontSize: () => ReturnType;
    };
  }
}

/** 选区字号（挂在 textStyle mark 上） */
export const NotebookFontSize = Extension.create<NotebookFontSizeOptions>({
  name: 'fontSize',

  addOptions() {
    return {
      types: ['textStyle'],
    };
  },

  addGlobalAttributes() {
    return [
      {
        types: this.options.types,
        attributes: {
          fontSize: {
            default: null,
            parseHTML: (element) => {
              const raw = element.style.fontSize;
              if (!raw) {
                return null;
              }
              return raw.replace(/['"]+/g, '');
            },
            renderHTML: (attributes) => {
              const fontSize = attributes.fontSize;
              if (typeof fontSize !== 'string' || !fontSize.trim()) {
                return {};
              }
              return { style: `font-size: ${fontSize}` };
            },
          },
        },
      },
    ];
  },

  addCommands() {
    return {
      setFontSize:
        (fontSize) =>
        ({ chain }) =>
          chain().setMark('textStyle', { fontSize }).run(),

      unsetFontSize:
        () =>
        ({ chain, editor }) => {
          const { fontSize: _removed, ...rest } = editor.getAttributes('textStyle') as Record<
            string,
            unknown
          >;
          const hasOther = Object.values(rest).some(
            (value) => value !== null && value !== undefined && value !== '',
          );
          if (hasOther) {
            return chain()
              .setMark('textStyle', { ...rest, fontSize: null })
              .run();
          }
          return chain().unsetMark('textStyle').run();
        },
    };
  },
});
