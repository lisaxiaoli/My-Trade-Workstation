import { ListItem, TaskItem, TaskList } from '@tiptap/extension-list';
import type { Editor } from '@tiptap/core';
import { Fragment, type Node as ProseMirrorNode } from '@tiptap/pm/model';
import { TextSelection } from '@tiptap/pm/state';

/**
 * 有序列表中的标题回车：拆成新的同级列表项（保持 H2 等层级），后续序号自动 +1。
 * 默认 splitBlock 会在同一条 li 里再拆一个标题，序号不会后移。
 */
function splitHeadingListItem(editor: Editor): boolean {
  const { state } = editor;
  const { $from, from, to, empty } = state.selection;
  if ($from.parent.type.name !== 'heading' || $from.depth < 2) {
    return false;
  }
  if ($from.node(-1).type.name !== 'listItem') {
    return false;
  }
  const listTypeName = $from.node(-2).type.name;
  if (listTypeName !== 'orderedList' && listTypeName !== 'bulletList') {
    return false;
  }

  const headingType = state.schema.nodes.heading;
  const listItemType = state.schema.nodes.listItem;
  if (!headingType || !listItemType) {
    return false;
  }

  const headingNode = $from.parent;
  const isEmptyHeading = headingNode.content.size === 0;
  const listItemNode = $from.node(-1);
  const isLastChild = $from.indexAfter(-1) === listItemNode.childCount;
  const isLastListItem = $from.indexAfter(-2) === $from.node(-2).childCount;

  if (isEmptyHeading && isLastChild && isLastListItem) {
    return editor.commands.liftListItem('listItem');
  }

  return editor
    .chain()
    .command(({ tr }) => {
      if (!empty) {
        tr.delete(from, to);
      }
      const mappedPos = tr.mapping.map(from);
      const $pos = tr.doc.resolve(mappedPos);
      if ($pos.parent.type.name !== 'heading' || $pos.depth < 2) {
        return false;
      }
      if ($pos.node(-1).type.name !== 'listItem') {
        return false;
      }

      const currentHeading = $pos.parent;
      const currentListItem = $pos.node(-1);
      const headingIndex = $pos.index(-1);
      const splitOffset = $pos.parentOffset;
      const beforeContent = currentHeading.content.cut(0, splitOffset);
      const afterContent = currentHeading.content.cut(splitOffset);

      const keptHeading = headingType.create(currentHeading.attrs, beforeContent);
      const newHeading = headingType.create(
        {
          level: currentHeading.attrs.level,
          headingId: `heading-${crypto.randomUUID()}`,
        },
        afterContent,
      );

      const nodesBefore: ProseMirrorNode[] = [];
      for (let index = 0; index < headingIndex; index += 1) {
        nodesBefore.push(currentListItem.child(index));
      }
      const nodesAfter: ProseMirrorNode[] = [];
      for (
        let index = headingIndex + 1;
        index < currentListItem.childCount;
        index += 1
      ) {
        nodesAfter.push(currentListItem.child(index));
      }

      const updatedItem = listItemType.create(
        currentListItem.attrs,
        Fragment.from([...nodesBefore, keptHeading]),
      );
      const insertedItem = listItemType.create(
        currentListItem.attrs,
        Fragment.from([newHeading, ...nodesAfter]),
      );

      const listItemPos = $pos.before(-1);
      tr.replaceWith(
        listItemPos,
        listItemPos + currentListItem.nodeSize,
        Fragment.from([updatedItem, insertedItem]),
      );
      const cursorPos = listItemPos + updatedItem.nodeSize + 2;
      tr.setSelection(TextSelection.near(tr.doc.resolve(cursorPos)));
      tr.scrollIntoView();
      return true;
    })
    .run();
}

/**
 * 允许列表项首块为标题（H1–H9），避免「先选 H2 再点有序列表」被降回正文。
 */
export const NotebookListItem = ListItem.extend({
  content: '(paragraph | heading) block*',

  addKeyboardShortcuts() {
    return {
      ...this.parent?.(),
      Enter: () => {
        if (splitHeadingListItem(this.editor)) {
          return true;
        }
        return this.editor.commands.splitListItem(this.name);
      },
    };
  },
});

function isHtmlElement(node: unknown): node is HTMLElement {
  return typeof HTMLElement !== 'undefined' && node instanceof HTMLElement;
}

/** 识别 marked GFM / TipTap 待办列表根节点 */
function isTaskListElement(element: HTMLElement): boolean {
  if (element.getAttribute('data-type') === 'taskList') {
    return true;
  }
  const items = Array.from(element.children).filter(
    (child) => child.tagName === 'LI',
  );
  if (items.length === 0) {
    return false;
  }
  return items.every((li) => {
    if (!isHtmlElement(li)) {
      return false;
    }
    return (
      li.getAttribute('data-type') === 'taskItem' ||
      Boolean(li.querySelector(':scope > input[type="checkbox"]'))
    );
  });
}

/**
 * 待办列表项：支持嵌套；解析 TipTap `data-type` 与 marked GFM checkbox HTML。
 */
export const NotebookTaskItem = TaskItem.extend({
  content: '(paragraph | heading) block*',

  addOptions() {
    const parent = this.parent?.();
    return {
      onReadOnlyChecked: parent?.onReadOnlyChecked,
      HTMLAttributes: parent?.HTMLAttributes ?? {},
      taskListTypeName: parent?.taskListTypeName ?? 'taskList',
      a11y: parent?.a11y,
      nested: true,
    };
  },

  parseHTML() {
    return [
      {
        tag: `li[data-type="${this.name}"]`,
        priority: 51,
      },
      {
        tag: 'li',
        priority: 51,
        getAttrs: (node) => {
          if (!isHtmlElement(node)) {
            return false;
          }
          const checkbox = node.querySelector(
            ':scope > input[type="checkbox"]',
          );
          if (!(checkbox instanceof HTMLInputElement)) {
            return false;
          }
          return { checked: checkbox.checked };
        },
      },
    ];
  },
});

/** 待办框列表（`- [ ]` / `- [x]`） */
export const NotebookTaskList = TaskList.extend({
  parseHTML() {
    return [
      {
        tag: `ul[data-type="${this.name}"]`,
        priority: 51,
      },
      {
        tag: 'ul',
        priority: 51,
        getAttrs: (node) => {
          if (!isHtmlElement(node)) {
            return false;
          }
          return isTaskListElement(node) ? null : false;
        },
      },
    ];
  },
}).configure({
  HTMLAttributes: {
    class: 'notebook-task-list',
  },
});
