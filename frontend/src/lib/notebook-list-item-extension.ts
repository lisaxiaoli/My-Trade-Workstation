import { ListItem } from '@tiptap/extension-list';

/**
 * 允许列表项首块为标题（H1–H9），避免「先选 H2 再点有序列表」被降回正文。
 */
export const NotebookListItem = ListItem.extend({
  content: '(paragraph | heading) block*',
});
