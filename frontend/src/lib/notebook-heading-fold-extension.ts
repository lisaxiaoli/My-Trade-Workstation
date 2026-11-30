import { Extension } from '@tiptap/core';
import type { Node as ProseMirrorNode } from '@tiptap/pm/model';
import { Plugin, PluginKey, type Transaction } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';

interface HeadingFoldEntry {
  pos: number;
  level: number;
}

interface HeadingFoldPluginState {
  collapsed: HeadingFoldEntry[];
  decorations: DecorationSet;
}

interface ToggleHeadingFoldMeta {
  pos: number;
}

interface RevealHeadingMeta {
  headingId: string;
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    notebookHeadingFold: {
      revealHeadingById: (headingId: string) => ReturnType;
    };
  }
}

const headingFoldKey = new PluginKey<HeadingFoldPluginState>(
  'notebookHeadingFold',
);
const TOGGLE_META_KEY = 'notebookHeadingFoldToggle';
const REVEAL_META_KEY = 'notebookHeadingFoldReveal';

function readHeadingLevel(
  doc: ProseMirrorNode,
  pos: number,
): number | null {
  const node = doc.nodeAt(pos);
  if (!node || node.type.name !== 'heading') {
    return null;
  }

  const raw = node.attrs.level as unknown;
  const level = typeof raw === 'number' ? raw : Number(raw);
  return Number.isInteger(level) && level >= 1 && level <= 9 ? level : null;
}

/**
 * 当前标题的范围截止到下一个同级或更高级标题之前。
 * 深层标题和其中正文均属于当前标题的子孙范围。
 */
function findFoldBoundary(
  doc: ProseMirrorNode,
  headingPos: number,
  headingLevel: number,
): number {
  let boundary = doc.content.size;

  doc.descendants((node, pos) => {
    if (pos <= headingPos || pos >= boundary || node.type.name !== 'heading') {
      return;
    }

    const raw = node.attrs.level as unknown;
    const level = typeof raw === 'number' ? raw : Number(raw);
    if (Number.isInteger(level) && level <= headingLevel) {
      boundary = pos;
    }
  });

  return boundary;
}

function createFoldButtonDecoration(
  headingPos: number,
  collapsed: boolean,
  insideOrderedList: boolean,
): Decoration {
  // headingPos + 1 是标题文本内容的起点，控件显示在标题左侧。
  return Decoration.widget(
    headingPos + 1,
    (view) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = insideOrderedList
        ? 'notebook-heading-fold-button is-numbered-heading'
        : 'notebook-heading-fold-button';
      button.contentEditable = 'false';
      button.setAttribute('aria-label', collapsed ? '展开标题内容' : '收起标题内容');
      button.setAttribute('title', collapsed ? '展开标题内容' : '收起标题内容');
      button.textContent = collapsed ? '▸' : '▾';

      button.addEventListener('mousedown', (event) => {
        event.preventDefault();
        event.stopPropagation();
      });
      button.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        view.dispatch(
          view.state.tr.setMeta(TOGGLE_META_KEY, { pos: headingPos }),
        );
      });

      return button;
    },
    {
      key: `heading-fold-${headingPos}-${collapsed ? 'closed' : 'open'}-${
        insideOrderedList ? 'numbered' : 'plain'
      }`,
      side: -1,
    },
  );
}

function readHeadingId(doc: ProseMirrorNode, pos: number): string {
  const node = doc.nodeAt(pos);
  if (!node || node.type.name !== 'heading') {
    return '';
  }
  const value = node.attrs.headingId as unknown;
  return typeof value === 'string' ? value.trim() : '';
}

function isHeadingInsideOrderedList(
  doc: ProseMirrorNode,
  headingPos: number,
): boolean {
  const resolved = doc.resolve(headingPos);
  if (resolved.parent.type.name !== 'listItem' || resolved.depth < 1) {
    return false;
  }
  return resolved.node(resolved.depth - 1).type.name === 'orderedList';
}

/**
 * 隐藏完全包含在 [from, to) 内的最外层块。
 * 若父容器跨越边界（例如一个列表同时包含当前 H2 和下一个 H1），
 * 则继续检查其子节点，避免把边界后的同级/高级标题一起隐藏。
 */
function appendHiddenDecorations(
  decorations: Decoration[],
  parent: ProseMirrorNode,
  parentContentStart: number,
  from: number,
  to: number,
): void {
  parent.forEach((node, offset) => {
    const nodePos = parentContentStart + offset;
    const nodeEnd = nodePos + node.nodeSize;

    if (nodeEnd <= from || nodePos >= to) {
      return;
    }

    if (node.isBlock && nodePos >= from && nodeEnd <= to) {
      decorations.push(
        Decoration.node(nodePos, nodeEnd, {
          class: 'notebook-fold-hidden',
        }),
      );
      return;
    }

    if (!node.isLeaf) {
      appendHiddenDecorations(
        decorations,
        node,
        nodePos + 1,
        from,
        to,
      );
    }
  });
}

function buildDecorations(
  doc: ProseMirrorNode,
  collapsedEntries: HeadingFoldEntry[],
): DecorationSet {
  const decorations: Decoration[] = [];
  const collapsedPositions = new Set(
    collapsedEntries.map((entry) => entry.pos),
  );

  // 所有标题始终渲染实体折叠按钮，不再依赖 CSS 伪元素。
  doc.descendants((node, pos) => {
    if (node.type.name !== 'heading') {
      return;
    }
    decorations.push(
      createFoldButtonDecoration(
        pos,
        collapsedPositions.has(pos),
        isHeadingInsideOrderedList(doc, pos),
      ),
    );
  });

  for (const entry of collapsedEntries) {
    const headingNode = doc.nodeAt(entry.pos);
    const level = readHeadingLevel(doc, entry.pos);
    if (!headingNode || level === null) {
      continue;
    }

    const headingEnd = entry.pos + headingNode.nodeSize;
    const boundary = findFoldBoundary(doc, entry.pos, level);

    decorations.push(
      Decoration.node(entry.pos, headingEnd, {
        class: 'notebook-fold-collapsed',
      }),
    );

    appendHiddenDecorations(
      decorations,
      doc,
      0,
      headingEnd,
      boundary,
    );
  }

  return DecorationSet.create(doc, decorations);
}

function mapCollapsedEntries(
  tr: Transaction,
  entries: HeadingFoldEntry[],
): HeadingFoldEntry[] {
  return entries
    .map((entry) => {
      const mapped = tr.mapping.mapResult(entry.pos, 1);
      if (mapped.deleted) {
        return null;
      }

      const level = readHeadingLevel(tr.doc, mapped.pos);
      if (level !== entry.level) {
        return null;
      }

      return { pos: mapped.pos, level: entry.level };
    })
    .filter((entry): entry is HeadingFoldEntry => entry !== null);
}

function findHeadingPosById(doc: ProseMirrorNode, headingId: string): number | null {
  let found: number | null = null;
  doc.descendants((node, pos) => {
    if (node.type.name !== 'heading') {
      return;
    }
    const currentHeadingId = readHeadingId(doc, pos);
    if (currentHeadingId === headingId) {
      found = pos;
      return false;
    }
  });
  return found;
}

function collectAncestorHeadingPositions(
  doc: ProseMirrorNode,
  headingPos: number,
): number[] {
  const targetLevel = readHeadingLevel(doc, headingPos);
  if (targetLevel === null) {
    return [];
  }

  const ancestors: Array<{ pos: number; level: number }> = [];
  doc.descendants((node, pos) => {
    if (node.type.name !== 'heading' || pos >= headingPos) {
      return;
    }

    const level = readHeadingLevel(doc, pos);
    if (level === null || level >= targetLevel) {
      return;
    }

    while (ancestors.length > 0 && ancestors[ancestors.length - 1]!.level >= level) {
      ancestors.pop();
    }

    const boundary = findFoldBoundary(doc, pos, level);
    if (headingPos < boundary) {
      ancestors.push({ pos, level });
    }
  });

  return ancestors.map((item) => item.pos);
}

function revealHeading(
  doc: ProseMirrorNode,
  collapsed: HeadingFoldEntry[],
  headingId: string,
): HeadingFoldEntry[] {
  const headingPos = findHeadingPosById(doc, headingId);
  if (headingPos === null) {
    return collapsed;
  }

  const revealPositions = new Set<number>([
    headingPos,
    ...collectAncestorHeadingPositions(doc, headingPos),
  ]);
  const next = collapsed.filter((entry) => !revealPositions.has(entry.pos));
  return next.length === collapsed.length ? collapsed : next;
}

export const NotebookHeadingFold = Extension.create({
  name: 'notebookHeadingFold',

  addCommands() {
    return {
      revealHeadingById:
        (headingId: string) =>
        ({ tr, dispatch }) => {
          if (!headingId.trim()) {
            return false;
          }
          if (dispatch) {
            dispatch(tr.setMeta(REVEAL_META_KEY, { headingId }));
          }
          return true;
        },
    }
  },

  addProseMirrorPlugins() {
    return [
      new Plugin<HeadingFoldPluginState>({
        key: headingFoldKey,

        state: {
          init: (_, state) => ({
            collapsed: [],
            decorations: buildDecorations(state.doc, []),
          }),

          apply: (tr, previous): HeadingFoldPluginState => {
            let collapsed = previous.collapsed;
            let changed = false;

            if (tr.docChanged) {
              collapsed = mapCollapsedEntries(tr, collapsed);
              changed = true;
            }

            const toggle = tr.getMeta(TOGGLE_META_KEY) as
              | ToggleHeadingFoldMeta
              | undefined;
            if (toggle) {
              const level = readHeadingLevel(tr.doc, toggle.pos);
              if (level !== null) {
                const alreadyCollapsed = collapsed.some(
                  (entry) => entry.pos === toggle.pos,
                );
                collapsed = alreadyCollapsed
                  ? collapsed.filter((entry) => entry.pos !== toggle.pos)
                  : [...collapsed, { pos: toggle.pos, level }];
                changed = true;
              }
            }

            const reveal = tr.getMeta(REVEAL_META_KEY) as
              | RevealHeadingMeta
              | undefined;
            if (reveal?.headingId) {
              const nextCollapsed = revealHeading(
                tr.doc,
                collapsed,
                reveal.headingId.trim(),
              );
              if (nextCollapsed !== collapsed) {
                collapsed = nextCollapsed;
                changed = true;
              }
            }

            if (!changed) {
              return previous;
            }

            return {
              collapsed,
              decorations: buildDecorations(tr.doc, collapsed),
            };
          },
        },

        props: {
          decorations: (state) =>
            headingFoldKey.getState(state)?.decorations ?? DecorationSet.empty,
        },
      }),
    ];
  },
});
