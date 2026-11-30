import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
  type ReactElement,
} from 'react';
import { message } from 'antd';
import { EditorContent, useEditor, type Editor } from '@tiptap/react';
import type { EditorView } from '@tiptap/pm/view';
import type { Node as ProseMirrorNode } from '@tiptap/pm/model';
import { DOMParser as ProseMirrorDOMParser } from '@tiptap/pm/model';
import { TextSelection } from '@tiptap/pm/state';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import { TextStyle } from '@tiptap/extension-text-style';
import { Color } from '@tiptap/extension-color';
import Highlight from '@tiptap/extension-highlight';
import Underline from '@tiptap/extension-underline';
import { NotebookExcelImportModal } from '@/components/business/NotebookExcelImportModal';
import {
  NotebookTableContextMenu,
  type NotebookTableContextMenuState,
} from '@/components/business/NotebookTableContextMenu';
import { NotebookToolbar } from '@/components/business/NotebookToolbar';
import { compressImageForUpload } from '@/lib/compress-image';
import {
  isExcelFile,
  matrixToTiptapTable,
  parseExcelFile,
  NOTEBOOK_EXCEL_ACCEPT,
  type ExcelSheetPreview,
} from '@/lib/notebook-excel';
import {
  NotebookListItem,
  NotebookTaskItem,
  NotebookTaskList,
} from '@/lib/notebook-list-item-extension';
import { NotebookHeading } from '@/lib/notebook-heading';
import { NotebookHeadingCopyLink } from '@/lib/notebook-heading-copy-link-extension';
import { NotebookHeadingFold } from '@/lib/notebook-heading-fold-extension';
import { NotebookCallout } from '@/lib/notebook-callout-extension';
import { fragmentToMarkdown } from '@/lib/notebook-callout-markdown';
import { NotebookLink } from '@/lib/notebook-link-extension';
import {
  recoveredTextToHtml,
  recoverPastedPlainText,
  shouldUseRecoveredPaste,
  preserveClipboardHtmlBreaks,
} from '@/lib/notebook-clipboard';
import { markdownToHtml } from '@/lib/notebook-markdown';
import { notebookTableExtensions } from '@/lib/notebook-table-extension';
import { NotebookFontSize } from '@/lib/notebook-font-size-extension';
import { notebookApi } from '@/services/notebook';
import { uploadApi } from '@/services/upload';
import { useNotebookEditorPrefs } from '@/hooks/use-notebook-editor-prefs';
import type { TiptapDoc } from '@/types/api';
import 'tippy.js/dist/tippy.css';

/** 将 HTML 以 ProseMirror slice 插入/替换当前选区 */
function replaceSelectionWithHtml(view: EditorView, html: string): void {
  const container = document.createElement('div');
  container.innerHTML = html;
  const slice = ProseMirrorDOMParser.fromSchema(view.state.schema).parseSlice(
    container,
    { preserveWhitespace: false },
  );
  view.dispatch(
    view.state.tr.replaceSelection(slice).scrollIntoView().setMeta('paste', true),
  );
}

interface NotebookEditorProps {
  notebookId: string;
  notebookTitle: string;
  editorRevision: number;
  content: TiptapDoc;
  folderId: string | null;
  focusHeadingId?: string | null;
  onContentChange: (content: TiptapDoc) => void;
  onOpenNotebook: (id: string, headingId?: string | null) => void;
  onFocusHeadingDone?: () => void;
  onNotebookCreated?: (id: string) => void;
}

interface ExcelImportState {
  fileName: string;
  sheets: ExcelSheetPreview[];
}

interface WikiLinkSegmentText {
  kind: 'text';
  value: string;
}

interface WikiLinkSegmentLink {
  kind: 'link';
  notebookTitle: string;
  headingTitle: string;
}

type WikiLinkSegment = WikiLinkSegmentText | WikiLinkSegmentLink;

const IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp,image/gif';
const WIKI_LINK_PATTERN = /\[\[([^\]\n#]+?)(?:#([^\]\n]+))?\]\]/g;

function findNotebookLinkNear(
  view: EditorView,
  pos: number,
): { pos: number; node: ProseMirrorNode } | null {
  const $pos = view.state.doc.resolve(pos);
  if ($pos.nodeAfter?.type.name === 'notebookLink') {
    return { pos, node: $pos.nodeAfter };
  }
  if ($pos.nodeBefore?.type.name === 'notebookLink') {
    const node = $pos.nodeBefore;
    return { pos: pos - node.nodeSize, node };
  }
  return null;
}

function scrollToHeading(editor: Editor, headingId: string): boolean {
  const targetId = headingId.trim();
  if (!targetId) {
    return false;
  }

  editor.chain().focus().revealHeadingById(targetId).run();
  const escaped =
    typeof window.CSS?.escape === 'function' ? window.CSS.escape(targetId) : targetId;
  const element = editor.view.dom.querySelector(
    `[data-heading-id="${escaped}"]`,
  ) as HTMLElement | null;
  if (!element) {
    return false;
  }

  element.scrollIntoView({ behavior: 'smooth', block: 'center' });
  element.classList.add('notebook-heading-link-target');
  window.setTimeout(() => {
    element.classList.remove('notebook-heading-link-target');
  }, 1800);
  return true;
}

function parseWikiLinkSegments(rawText: string): WikiLinkSegment[] {
  const segments: WikiLinkSegment[] = [];
  WIKI_LINK_PATTERN.lastIndex = 0;
  let last = 0;
  let matched: RegExpExecArray | null = WIKI_LINK_PATTERN.exec(rawText);
  while (matched) {
    const [full, notebookRaw, headingRaw] = matched;
    const start = matched.index;
    if (start > last) {
      segments.push({
        kind: 'text',
        value: rawText.slice(last, start),
      });
    }

    const notebookTitle = notebookRaw.trim();
    const headingTitle = (headingRaw ?? '').trim();
    if (notebookTitle) {
      segments.push({
        kind: 'link',
        notebookTitle,
        headingTitle,
      });
    } else if (full) {
      segments.push({
        kind: 'text',
        value: full,
      });
    }

    last = start + full.length;
    matched = WIKI_LINK_PATTERN.exec(rawText);
  }

  if (last < rawText.length) {
    segments.push({
      kind: 'text',
      value: rawText.slice(last),
    });
  }

  return segments;
}

export function NotebookEditor({
  notebookId,
  notebookTitle,
  editorRevision,
  content,
  folderId,
  focusHeadingId,
  onContentChange,
  onOpenNotebook,
  onFocusHeadingDone,
  onNotebookCreated,
}: NotebookEditorProps): ReactElement {
  const imageInputRef = useRef<HTMLInputElement>(null);
  const excelInputRef = useRef<HTMLInputElement>(null);
  const uploadingRef = useRef(false);
  const creatingLinkRef = useRef(false);
  const editorRef = useRef<Editor | null>(null);
  const onContentChangeRef = useRef(onContentChange);
  const onOpenNotebookRef = useRef(onOpenNotebook);
  const onFocusHeadingDoneRef = useRef(onFocusHeadingDone);
  const onNotebookCreatedRef = useRef(onNotebookCreated);
  const folderIdRef = useRef(folderId);
  const notebookTitleRef = useRef(notebookTitle);
  const lastFocusedHeadingIdRef = useRef<string | null>(null);
  const [excelImport, setExcelImport] = useState<ExcelImportState | null>(null);
  const [excelImporting, setExcelImporting] = useState(false);
  const [aiStructuring, setAiStructuring] = useState(false);
  const [tableCtxMenu, setTableCtxMenu] =
    useState<NotebookTableContextMenuState | null>(null);
  const { bodyFontSize, setBodyFontSize } = useNotebookEditorPrefs();

  useEffect(() => {
    onContentChangeRef.current = onContentChange;
  }, [onContentChange]);

  useEffect(() => {
    onOpenNotebookRef.current = onOpenNotebook;
  }, [onOpenNotebook]);

  useEffect(() => {
    onFocusHeadingDoneRef.current = onFocusHeadingDone;
  }, [onFocusHeadingDone]);

  useEffect(() => {
    onNotebookCreatedRef.current = onNotebookCreated;
  }, [onNotebookCreated]);

  useEffect(() => {
    folderIdRef.current = folderId;
  }, [folderId]);

  useEffect(() => {
    notebookTitleRef.current = notebookTitle;
  }, [notebookTitle]);

  const uploadAndInsert = useCallback(async (file: File): Promise<void> => {
    if (!file.type.startsWith('image/')) {
      message.warning('仅支持上传图片');
      return;
    }
    if (uploadingRef.current) {
      return;
    }
    uploadingRef.current = true;
    const hide = message.loading('图片处理并上传中…', 0);
    try {
      const compressed = await compressImageForUpload(file);
      const result = await uploadApi.uploadImage(compressed);
      editorRef.current?.chain().focus().setImage({ src: result.url }).run();
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : '图片上传失败';
      message.error(msg);
    } finally {
      hide();
      uploadingRef.current = false;
    }
  }, []);

  const insertExcelSheet = useCallback((sheet: ExcelSheetPreview): void => {
    const current = editorRef.current;
    if (!current) {
      return;
    }
    try {
      const { table, limits } = matrixToTiptapTable(sheet.matrix);
      current.chain().focus().insertContent(table).run();
      const tips: string[] = [`已导入工作表「${sheet.name}」`];
      if (limits.truncatedRows || limits.truncatedCols) {
        tips.push(
          `已截断为 ${limits.importedRows} 行 × ${limits.importedCols} 列`,
        );
      }
      message.success(tips.join('；'));
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : '导入表格失败';
      message.error(msg);
    }
  }, []);

  const beginExcelImport = useCallback(async (file: File): Promise<void> => {
    const hide = message.loading('正在解析 Excel…', 0);
    try {
      const parsed = await parseExcelFile(file);
      if (parsed.sheets.length === 1) {
        insertExcelSheet(parsed.sheets[0]);
        return;
      }
      setExcelImport({
        fileName: file.name,
        sheets: parsed.sheets,
      });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : '解析 Excel 失败';
      message.error(msg);
    } finally {
      hide();
    }
  }, [insertExcelSheet]);

  const materializePendingLink = useCallback(
    async (view: EditorView, pos: number, title: string): Promise<void> => {
      if (creatingLinkRef.current) {
        return;
      }
      const trimmed = title.trim();
      if (!trimmed) {
        message.warning('链接标题为空，无法创建');
        return;
      }
      creatingLinkRef.current = true;
      const hide = message.loading(`正在创建「${trimmed}」…`, 0);
      try {
        const created = await notebookApi.ensureByTitle({
          title: trimmed,
          folderId: folderIdRef.current,
        });
        const found = findNotebookLinkNear(view, pos);
        if (found) {
          const tr = view.state.tr.setNodeMarkup(found.pos, undefined, {
            notebookId: created.id,
            title: created.title,
            headingId: null,
            headingTitle: '',
            pending: false,
            broken: false,
            brokenHeading: false,
          });
          view.dispatch(tr);
        }
        message.success(`已创建笔记「${created.title}」`);
        onNotebookCreatedRef.current?.(created.id);
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : '创建笔记失败';
        message.error(msg);
      } finally {
        hide();
        creatingLinkRef.current = false;
      }
    },
    [],
  );

  const pasteWikiLinksFromPlainText = useCallback(
    async (view: EditorView, plainText: string): Promise<boolean> => {
      const segments = parseWikiLinkSegments(plainText);
      if (segments.length === 0 || !segments.some((item) => item.kind === 'link')) {
        return false;
      }

      const from = view.state.selection.from;
      const to = view.state.selection.to;
      const linkSegments = segments.filter(
        (item): item is WikiLinkSegmentLink => item.kind === 'link',
      );
      const uniqueTitles = [...new Set(linkSegments.map((item) => item.notebookTitle))];
      const notebookByTitle = new Map<string, { id: string; title: string }>();
      const headingByNotebookId = new Map<string, Map<string, string>>();

      const hide = message.loading('正在解析链接…', 0);
      try {
        await Promise.all(
          uniqueTitles.map(async (title) => {
            const listed = await notebookApi.list({
              keyword: title,
              page: 1,
              pageSize: 20,
            });
            const matched = listed.items.find(
              (item) => item.title.trim().toLowerCase() === title.toLowerCase(),
            );
            if (!matched) {
              return;
            }
            notebookByTitle.set(title.toLowerCase(), {
              id: matched.id,
              title: matched.title,
            });
          }),
        );

        const notebookIdsNeedHeading = [
          ...new Set(
            linkSegments
              .filter((item) => item.headingTitle)
              .map(
                (item) =>
                  notebookByTitle.get(item.notebookTitle.toLowerCase())?.id ?? '',
              )
              .filter(Boolean),
          ),
        ];
        await Promise.all(
          notebookIdsNeedHeading.map(async (id) => {
            const headings = await notebookApi.getHeadings(id);
            headingByNotebookId.set(
              id,
              new Map(
                headings.items.map((item) => [item.title.trim().toLowerCase(), item.id]),
              ),
            );
          }),
        );

        const contentNodes: Array<Record<string, unknown>> = [];
        for (const item of segments) {
          if (item.kind === 'text') {
            if (item.value) {
              contentNodes.push({ type: 'text', text: item.value });
            }
            continue;
          }

          const matchedNotebook = notebookByTitle.get(item.notebookTitle.toLowerCase());
          if (!matchedNotebook) {
            contentNodes.push({
              type: 'notebookLink',
              attrs: {
                notebookId: null,
                title: item.notebookTitle,
                headingId: null,
                headingTitle: item.headingTitle,
                pending: true,
                broken: false,
                brokenHeading: false,
              },
            });
            continue;
          }

          const headingMap = headingByNotebookId.get(matchedNotebook.id);
          const headingId = item.headingTitle
            ? headingMap?.get(item.headingTitle.toLowerCase()) ?? null
            : null;

          contentNodes.push({
            type: 'notebookLink',
            attrs: {
              notebookId: matchedNotebook.id,
              title: matchedNotebook.title,
              headingId,
              headingTitle: item.headingTitle,
              pending: false,
              broken: false,
              brokenHeading: Boolean(item.headingTitle) && !headingId,
            },
          });
        }

        if (contentNodes.length === 0) {
          return false;
        }

        const current = editorRef.current;
        if (!current) {
          return false;
        }
        current.chain().focus().insertContentAt({ from, to }, contentNodes).run();
        return true;
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : '解析链接失败';
        message.error(msg);
        return false;
      } finally {
        hide();
      }
    },
    [],
  );

  const editor = useEditor(
    {
      immediatelyRender: false,
      extensions: [
        StarterKit.configure({
          heading: false,
          listItem: false,
          blockquote: {
            HTMLAttributes: {
              class: 'notebook-blockquote',
            },
          },
        }),
        NotebookListItem,
        NotebookTaskList,
        NotebookTaskItem,
        NotebookHeading,
        NotebookHeadingFold,
        NotebookHeadingCopyLink.configure({
          getNotebookId: () => notebookId,
          getNotebookTitle: () => notebookTitleRef.current,
          onCopied: () => message.success('已复制标题链接'),
          onCopyFailed: (msg) => message.warning(msg),
        }),
        NotebookCallout,
        TextStyle,
        NotebookFontSize,
        Color,
        Highlight.configure({
          multicolor: true,
        }),
        Underline,
        ...notebookTableExtensions,
        Image.configure({
          allowBase64: false,
          HTMLAttributes: {
            class: 'notebook-editor-image',
          },
        }),
        Link.configure({
          openOnClick: false,
          autolink: true,
          HTMLAttributes: {
            rel: 'noopener noreferrer',
            target: '_blank',
          },
        }),
        NotebookLink.configure({
          excludeNotebookId: notebookId,
        }),
        Placeholder.configure({
          placeholder: '开始记录外贸工作笔记… 输入 [[ 可插入或创建笔记链接',
        }),
      ],
      content,
      editorProps: {
        attributes: {
          class: 'notebook-editor-prose focus:outline-none',
        },
        clipboardTextSerializer: (slice) => fragmentToMarkdown(slice.content),
        handleDOMEvents: {
          contextmenu: (view, event): boolean => {
            const target = event.target as HTMLElement | null;
            const cell = target?.closest('td, th');
            if (!cell || !view.dom.contains(cell)) {
              return false;
            }
            const pos = view.posAtDOM(cell, 0);
            if (pos == null) {
              return false;
            }
            const $pos = view.state.doc.resolve(pos);
            view.dispatch(view.state.tr.setSelection(TextSelection.near($pos)));
            event.preventDefault();
            const menuWidth = 300;
            const menuHeight = 320;
            const x = Math.min(event.clientX, window.innerWidth - menuWidth - 8);
            const y = Math.min(event.clientY, window.innerHeight - menuHeight - 8);
            setTableCtxMenu({ x: Math.max(8, x), y: Math.max(8, y) });
            return true;
          },
        },
        handleClick: (view, pos, event): boolean => {
          const target = (event.target as HTMLElement | null)?.closest(
            '[data-notebook-link]',
          ) as HTMLElement | null;
          if (!target) {
            return false;
          }
          event.preventDefault();
          if (target.getAttribute('data-broken') === 'true') {
            message.warning('目标笔记已删除（死链）');
            return true;
          }
          const pending = target.getAttribute('data-pending') === 'true';
          const id = target.getAttribute('data-notebook-id');
          const title = target.getAttribute('data-title') ?? '';
          const headingId = target.getAttribute('data-heading-id');
          const brokenHeading =
            target.getAttribute('data-broken-heading') === 'true';
          if (pending || !id) {
            void materializePendingLink(view, pos, title);
            return true;
          }
          if (brokenHeading) {
            message.warning('目标标题已不存在，已打开原笔记');
            onOpenNotebookRef.current(id, null);
            return true;
          }
          if (id === notebookId && headingId) {
            const currentEditor = editorRef.current;
            if (currentEditor) {
              scrollToHeading(currentEditor, headingId);
            }
            return true;
          }
          onOpenNotebookRef.current(id, headingId);
          return true;
        },
        handlePaste: (view, event): boolean => {
          const items = event.clipboardData?.items;
          if (items) {
            for (const item of Array.from(items)) {
              if (item.type.startsWith('image/')) {
                const file = item.getAsFile();
                if (!file) {
                  continue;
                }
                event.preventDefault();
                void uploadAndInsert(file);
                return true;
              }
            }
          }

          const plain = event.clipboardData?.getData('text/plain') ?? '';
          const clipboardHtml = event.clipboardData?.getData('text/html') ?? '';
          if (clipboardHtml.includes('data-notebook-link')) {
            return false;
          }
          if (WIKI_LINK_PATTERN.test(plain)) {
            WIKI_LINK_PATTERN.lastIndex = 0;
            event.preventDefault();
            void pasteWikiLinksFromPlainText(view, plain);
            return true;
          }
          WIKI_LINK_PATTERN.lastIndex = 0;

          const recovered = recoverPastedPlainText(plain, clipboardHtml);
          if (shouldUseRecoveredPaste(plain, clipboardHtml, recovered)) {
            const html = recoveredTextToHtml(recovered);
            if (html) {
              event.preventDefault();
              replaceSelectionWithHtml(view, html);
              return true;
            }
          }
          return false;
        },
        transformPastedHTML: (html: string): string => preserveClipboardHtmlBreaks(html),
        handleDrop: (_view, event): boolean => {
          const files = event.dataTransfer?.files;
          if (!files || files.length === 0) {
            return false;
          }
          const list = Array.from(files);
          const excel = list.find((file) => isExcelFile(file));
          if (excel) {
            event.preventDefault();
            void beginExcelImport(excel);
            return true;
          }
          const image = list.find((file) => file.type.startsWith('image/'));
          if (!image) {
            return false;
          }
          event.preventDefault();
          void uploadAndInsert(image);
          return true;
        },
      },
      onUpdate: ({ editor: current }): void => {
        onContentChangeRef.current(current.getJSON() as TiptapDoc);
      },
    },
    [
      notebookId,
      editorRevision,
      uploadAndInsert,
      materializePendingLink,
      beginExcelImport,
      pasteWikiLinksFromPlainText,
    ],
  );

  useEffect(() => {
    editorRef.current = editor;
  }, [editor]);

  useEffect(() => {
    if (!editor || !focusHeadingId) {
      return;
    }
    if (lastFocusedHeadingIdRef.current === `${notebookId}:${focusHeadingId}`) {
      return;
    }

    const timer = window.setTimeout(() => {
      const focused = scrollToHeading(editor, focusHeadingId);
      if (focused) {
        lastFocusedHeadingIdRef.current = `${notebookId}:${focusHeadingId}`;
      }
      onFocusHeadingDoneRef.current?.();
    }, 60);

    return () => window.clearTimeout(timer);
  }, [editor, focusHeadingId, notebookId]);

  const onImageSelected = (event: ChangeEvent<HTMLInputElement>): void => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }
    void uploadAndInsert(file);
  };

  const onExcelSelected = (event: ChangeEvent<HTMLInputElement>): void => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }
    void beginExcelImport(file);
  };

  const runAiStructure = async (): Promise<void> => {
    const current = editorRef.current;
    if (!current || aiStructuring) {
      return;
    }

    const { from, to, empty } = current.state.selection;
    const text = empty
      ? current.getText({ blockSeparator: '\n' })
      : current.state.doc.textBetween(from, to, '\n');
    const trimmed = text.trim();
    if (!trimmed) {
      message.warning(empty ? '正文为空，无法排版' : '请先选中要排版的文本');
      return;
    }
    if (trimmed.length > 50000) {
      message.warning('文本过长，请分段后再试（最多约 5 万字）');
      return;
    }

    setAiStructuring(true);
    const hide = message.loading('智能排版中…', 0);
    try {
      const { markdown } = await notebookApi.aiStructure(trimmed);
      const html = markdownToHtml(markdown);
      if (!html) {
        message.error('排版结果为空，请重试');
        return;
      }
      if (empty) {
        current.commands.setContent(html);
      } else {
        current.chain().focus().insertContent(html).run();
      }
      message.success('已完成智能排版');
    } catch (error: unknown) {
      const msg =
        error instanceof Error ? error.message : '智能排版失败，请稍后重试';
      message.error(msg);
    } finally {
      hide();
      setAiStructuring(false);
    }
  };

  const confirmExcelSheet = (sheetName: string): void => {
    if (!excelImport) {
      return;
    }
    const sheet = excelImport.sheets.find((item) => item.name === sheetName);
    if (!sheet) {
      message.error('未找到所选工作表');
      return;
    }
    setExcelImporting(true);
    try {
      insertExcelSheet(sheet);
      setExcelImport(null);
    } finally {
      setExcelImporting(false);
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <NotebookToolbar
        editor={editor}
        aiStructuring={aiStructuring}
        bodyFontSize={bodyFontSize}
        onBodyFontSizeChange={setBodyFontSize}
        onInsertImage={() => imageInputRef.current?.click()}
        onImportExcel={() => excelInputRef.current?.click()}
        onAiStructure={() => {
          void runAiStructure();
        }}
      />
      <div
        className="min-h-0 flex-1 overflow-y-auto px-4 py-3"
        style={
          {
            '--notebook-body-font-size': `${bodyFontSize}px`,
          } as CSSProperties
        }
      >
        <EditorContent editor={editor} />
      </div>
      <input
        ref={imageInputRef}
        type="file"
        accept={IMAGE_ACCEPT}
        className="hidden"
        onChange={onImageSelected}
      />
      <input
        ref={excelInputRef}
        type="file"
        accept={NOTEBOOK_EXCEL_ACCEPT}
        className="hidden"
        onChange={onExcelSelected}
      />
      <NotebookExcelImportModal
        open={excelImport !== null}
        fileName={excelImport?.fileName ?? ''}
        sheets={excelImport?.sheets ?? []}
        confirmLoading={excelImporting}
        onCancel={() => setExcelImport(null)}
        onConfirm={confirmExcelSheet}
      />
      <NotebookTableContextMenu
        editor={editor}
        state={tableCtxMenu}
        onClose={() => setTableCtxMenu(null)}
      />
    </div>
  );
}
