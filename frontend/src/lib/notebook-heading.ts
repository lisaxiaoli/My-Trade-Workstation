import type { Editor } from '@tiptap/core'
import Heading, { type Level } from '@tiptap/extension-heading'

/** 笔记本支持的标题级别（含非标准 H7–H9） */
export type NotebookHeadingLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9

export const NOTEBOOK_HEADING_LEVELS: NotebookHeadingLevel[] = [1, 2, 3, 4, 5, 6, 7, 8, 9]

function isNotebookHeadingLevel(value: number): value is NotebookHeadingLevel {
  return NOTEBOOK_HEADING_LEVELS.includes(value as NotebookHeadingLevel)
}

/** 当前选区对应的块类型：正文或 H1–H9 */
export function getActiveNotebookHeadingValue(editor: Editor | null): string {
  if (!editor?.isActive('heading')) {
    return 'paragraph'
  }
  const raw = editor.getAttributes('heading').level as unknown
  const level = typeof raw === 'number' ? raw : Number(raw)
  return isNotebookHeadingLevel(level) ? String(level) : 'paragraph'
}

/**
 * 扩展官方 Heading，允许 level=7/8/9（渲染为 h7–h9，配合 CSS 展示）
 */
export const NotebookHeading = Heading.extend({
  addOptions() {
    const parent = this.parent?.()
    return {
      levels: NOTEBOOK_HEADING_LEVELS as unknown as Level[],
      HTMLAttributes: parent?.HTMLAttributes ?? {},
    }
  },

  addAttributes() {
    return {
      ...this.parent?.(),
      headingId: {
        default: null,
        parseHTML: (element) => element.getAttribute('data-heading-id'),
        renderHTML: (attributes) => {
          if (typeof attributes.headingId !== 'string' || !attributes.headingId.trim()) {
            return {}
          }
          return {
            id: attributes.headingId,
            'data-heading-id': attributes.headingId,
          }
        },
      },
    }
  },
})
