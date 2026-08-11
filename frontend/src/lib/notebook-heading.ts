import Heading, { type Level } from '@tiptap/extension-heading'

/** 笔记本支持的标题级别（含非标准 H7–H9） */
export type NotebookHeadingLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9

export const NOTEBOOK_HEADING_LEVELS: NotebookHeadingLevel[] = [1, 2, 3, 4, 5, 6, 7, 8, 9]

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
})
