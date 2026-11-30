import { useEffect, useState, type ReactElement } from 'react';
import { Button, Input, Popover, Select, Space, Tooltip } from 'antd';
import {
  BoldOutlined,
  ItalicOutlined,
  UnderlineOutlined,
  OrderedListOutlined,
  UnorderedListOutlined,
  CheckSquareOutlined,
  StrikethroughOutlined,
  CodeOutlined,
  LinkOutlined,
  PictureOutlined,
  UndoOutlined,
  RedoOutlined,
  FontColorsOutlined,
  HighlightOutlined,
  FileSearchOutlined,
  TableOutlined,
  FileExcelOutlined,
  FormatPainterOutlined,
  ContainerOutlined,
  DownOutlined,
  RightOutlined,
  CommentOutlined,
} from '@ant-design/icons';
import type { Editor } from '@tiptap/react';
import type { Level } from '@tiptap/extension-heading';
import { NotebookTableToolbar } from '@/components/business/NotebookTableToolbar';
import {
  NOTEBOOK_CALLOUT_DEFAULT_VARIANT,
  NOTEBOOK_CALLOUT_VARIANTS,
  getActiveCalloutCollapsed,
  getActiveCalloutTitle,
  getActiveCalloutVariant,
  isActiveInCallout,
  type NotebookCalloutVariant,
} from '@/lib/notebook-callout-extension';
import {
  NotebookInsertTableModal,
  type NotebookInsertTableResult,
} from '@/components/business/NotebookInsertTableModal';
import {
  NOTEBOOK_HIGHLIGHT_COLORS,
  NOTEBOOK_TEXT_COLORS,
} from '@/lib/notebook-editor-colors';
import {
  NOTEBOOK_BODY_FONT_SIZE_OPTIONS,
  NOTEBOOK_SELECTION_FONT_SIZE_OPTIONS,
} from '@/lib/notebook-editor-font-size';
import {
  NOTEBOOK_HEADING_LEVELS,
  getActiveNotebookHeadingValue,
  type NotebookHeadingLevel,
} from '@/lib/notebook-heading';

interface NotebookToolbarProps {
  editor: Editor | null;
  aiStructuring?: boolean;
  bodyFontSize: number;
  onBodyFontSizeChange: (size: number) => void;
  onInsertImage: () => void;
  onImportExcel: () => void;
  onAiStructure: () => void;
}

interface ToolbarButtonProps {
  title: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  icon: ReactElement;
}

function ToolbarButton({
  title,
  active = false,
  disabled = false,
  onClick,
  icon,
}: ToolbarButtonProps): ReactElement {
  return (
    <Tooltip title={title}>
      <Button
        type={active ? 'primary' : 'text'}
        size="small"
        disabled={disabled}
        icon={icon}
        onClick={onClick}
      />
    </Tooltip>
  );
}

interface ColorSwatchPanelProps {
  colors: ReadonlyArray<{ label: string; value: string }>;
  current?: string;
  onPick: (value: string) => void;
}

function ColorSwatchPanel({
  colors,
  current,
  onPick,
}: ColorSwatchPanelProps): ReactElement {
  return (
    <div className="grid w-[168px] grid-cols-4 gap-1.5 p-1">
      {colors.map((item) => {
        const isDefault = item.value === '';
        const active = (current ?? '') === item.value;
        return (
          <Tooltip key={item.label} title={item.label}>
            <button
              type="button"
              className={`flex h-7 w-7 items-center justify-center rounded-md border transition-shadow ${
                active ? 'ring-2 ring-slate-400 ring-offset-1' : 'hover:ring-1 hover:ring-slate-300'
              } ${isDefault ? 'border-dashed border-slate-300 bg-white text-[10px] text-slate-500' : 'border-slate-200'}`}
              style={isDefault ? undefined : { backgroundColor: item.value }}
              onClick={() => onPick(item.value)}
            >
              {isDefault ? '无' : null}
            </button>
          </Tooltip>
        );
      })}
    </div>
  );
}

export function NotebookToolbar({
  editor,
  aiStructuring = false,
  bodyFontSize,
  onBodyFontSizeChange,
  onInsertImage,
  onImportExcel,
  onAiStructure,
}: NotebookToolbarProps): ReactElement {
  const [, setRenderTick] = useState(0);
  const [tableModalOpen, setTableModalOpen] = useState(false);
  const disabled = !editor || aiStructuring;

  useEffect(() => {
    if (!editor) {
      return;
    }
    const refresh = (): void => {
      setRenderTick((value) => value + 1);
    };
    editor.on('selectionUpdate', refresh);
    editor.on('transaction', refresh);
    return () => {
      editor.off('selectionUpdate', refresh);
      editor.off('transaction', refresh);
    };
  }, [editor]);

  const currentTextColor =
    typeof editor?.getAttributes('textStyle').color === 'string'
      ? (editor.getAttributes('textStyle').color as string)
      : '';
  const currentHighlight =
    typeof editor?.getAttributes('highlight').color === 'string'
      ? (editor.getAttributes('highlight').color as string)
      : editor?.isActive('highlight')
        ? NOTEBOOK_HIGHLIGHT_COLORS[1]?.value ?? ''
        : '';
  const currentFontSize =
    typeof editor?.getAttributes('textStyle').fontSize === 'string'
      ? (editor.getAttributes('textStyle').fontSize as string)
      : '';

  const applyFontSize = (value: string): void => {
    if (!editor) {
      return;
    }
    if (!value) {
      editor.chain().focus().unsetFontSize().run();
      return;
    }
    editor.chain().focus().setFontSize(value).run();
  };

  const setLink = (): void => {
    if (!editor) {
      return;
    }
    const previous = editor.getAttributes('link').href as string | undefined;
    const url = window.prompt('输入链接地址', previous ?? 'https://');
    if (url === null) {
      return;
    }
    if (url.trim() === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: url.trim() }).run();
  };

  const insertNotebookLinkTrigger = (): void => {
    editor?.chain().focus().insertContent('[[').run();
  };

  const applyTextColor = (value: string): void => {
    if (!editor) {
      return;
    }
    if (!value) {
      editor.chain().focus().unsetColor().run();
      return;
    }
    editor.chain().focus().setColor(value).run();
  };

  const applyHighlight = (value: string): void => {
    if (!editor) {
      return;
    }
    if (!value) {
      editor.chain().focus().unsetHighlight().run();
      return;
    }
    editor.chain().focus().setHighlight({ color: value }).run();
  };

  const currentHeadingValue = getActiveNotebookHeadingValue(editor);

  const applyBlockType = (value: string): void => {
    if (!editor) {
      return;
    }
    if (value === 'paragraph') {
      editor.chain().focus().setParagraph().run();
      return;
    }
    const level = Number(value) as NotebookHeadingLevel;
    if (!NOTEBOOK_HEADING_LEVELS.includes(level)) {
      return;
    }
    editor
      .chain()
      .focus()
      .setHeading({ level: level as unknown as Level })
      .run();
  };

  const insertEmptyTable = (values: NotebookInsertTableResult): void => {
    editor
      ?.chain()
      .focus()
      .insertTable({
        rows: values.rows,
        cols: values.cols,
        withHeaderRow: values.withHeaderRow,
      })
      .run();
    setTableModalOpen(false);
  };

  const calloutActive = editor ? isActiveInCallout(editor) : false;
  const currentCalloutVariant = editor
    ? getActiveCalloutVariant(editor)
    : NOTEBOOK_CALLOUT_DEFAULT_VARIANT;
  const currentCalloutTitle = editor ? getActiveCalloutTitle(editor) : '';
  const currentCalloutCollapsed = editor ? getActiveCalloutCollapsed(editor) : false;

  const toggleCalloutBlock = (): void => {
    editor
      ?.chain()
      .focus()
      .toggleCallout({ variant: currentCalloutVariant })
      .run();
  };

  const applyCalloutVariant = (value: NotebookCalloutVariant): void => {
    if (!editor) {
      return;
    }
    if (calloutActive) {
      editor.chain().focus().setCalloutVariant(value).run();
      return;
    }
    editor.chain().focus().insertCallout({ variant: value }).run();
  };

  const applyCalloutTitle = (value: string): void => {
    editor?.chain().focus().setCalloutTitle(value).run();
  };

  const toggleCalloutCollapsed = (): void => {
    editor?.chain().focus().toggleCalloutCollapsed().run();
  };

  return (
    <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 px-3 py-2">
      <Space size={2} wrap>
        <ToolbarButton
          title="撤销"
          disabled={disabled || !editor?.can().undo()}
          icon={<UndoOutlined />}
          onClick={() => editor?.chain().focus().undo().run()}
        />
        <ToolbarButton
          title="重做"
          disabled={disabled || !editor?.can().redo()}
          icon={<RedoOutlined />}
          onClick={() => editor?.chain().focus().redo().run()}
        />
        <span className="mx-1 h-4 w-px bg-slate-200" />
        <ToolbarButton
          title="粗体"
          active={editor?.isActive('bold')}
          disabled={disabled}
          icon={<BoldOutlined />}
          onClick={() => editor?.chain().focus().toggleBold().run()}
        />
        <ToolbarButton
          title="斜体"
          active={editor?.isActive('italic')}
          disabled={disabled}
          icon={<ItalicOutlined />}
          onClick={() => editor?.chain().focus().toggleItalic().run()}
        />
        <ToolbarButton
          title="下划线"
          active={editor?.isActive('underline')}
          disabled={disabled}
          icon={<UnderlineOutlined />}
          onClick={() => editor?.chain().focus().toggleUnderline().run()}
        />
        <ToolbarButton
          title="删除线"
          active={editor?.isActive('strike')}
          disabled={disabled}
          icon={<StrikethroughOutlined />}
          onClick={() => editor?.chain().focus().toggleStrike().run()}
        />
        <ToolbarButton
          title="行内代码"
          active={editor?.isActive('code')}
          disabled={disabled}
          icon={<CodeOutlined />}
          onClick={() => editor?.chain().focus().toggleCode().run()}
        />
        <Popover
          trigger="click"
          placement="bottomLeft"
          content={
            <ColorSwatchPanel
              colors={NOTEBOOK_TEXT_COLORS}
              current={currentTextColor}
              onPick={applyTextColor}
            />
          }
        >
          <Tooltip title="字体颜色">
            <Button
              type={currentTextColor ? 'primary' : 'text'}
              size="small"
              disabled={disabled}
              icon={
                <span className="relative inline-flex flex-col items-center">
                  <FontColorsOutlined />
                  <span
                    className="mt-0.5 h-0.5 w-3 rounded-sm"
                    style={{ backgroundColor: currentTextColor || '#334155' }}
                  />
                </span>
              }
            />
          </Tooltip>
        </Popover>
        <Popover
          trigger="click"
          placement="bottomLeft"
          content={
            <ColorSwatchPanel
              colors={NOTEBOOK_HIGHLIGHT_COLORS}
              current={currentHighlight}
              onPick={applyHighlight}
            />
          }
        >
          <Tooltip title="高亮">
            <Button
              type={editor?.isActive('highlight') ? 'primary' : 'text'}
              size="small"
              disabled={disabled}
              icon={
                <span className="relative inline-flex flex-col items-center">
                  <HighlightOutlined />
                  <span
                    className="mt-0.5 h-0.5 w-3 rounded-sm"
                    style={{
                      backgroundColor: currentHighlight || '#fef08a',
                    }}
                  />
                </span>
              }
            />
          </Tooltip>
        </Popover>
        <Tooltip title="选区字号（未单独设置时跟随全局正文）">
          <Select
            size="small"
            disabled={disabled}
            value={currentFontSize || ''}
            onChange={applyFontSize}
            className="w-[68px]"
            options={NOTEBOOK_SELECTION_FONT_SIZE_OPTIONS.map((item) => ({
              value: item.value,
              label: item.label,
            }))}
          />
        </Tooltip>
        <Tooltip title="全局正文字号（未单独设字号的正文）">
          <Select
            size="small"
            disabled={aiStructuring}
            value={bodyFontSize}
            onChange={onBodyFontSizeChange}
            className="w-[68px]"
            options={NOTEBOOK_BODY_FONT_SIZE_OPTIONS.map((item) => ({
              value: item.value,
              label: `${item.label}px`,
            }))}
          />
        </Tooltip>
        <span className="mx-1 h-4 w-px bg-slate-200" />
        <Select
          size="small"
          disabled={disabled}
          value={currentHeadingValue}
          onChange={applyBlockType}
          className="w-[88px]"
          options={[
            { value: 'paragraph', label: '正文' },
            ...NOTEBOOK_HEADING_LEVELS.map((level) => ({
              value: String(level),
              label: `H${level}`,
            })),
          ]}
        />
        <ToolbarButton
          title="无序列表"
          active={editor?.isActive('bulletList')}
          disabled={disabled}
          icon={<UnorderedListOutlined />}
          onClick={() => editor?.chain().focus().toggleBulletList().run()}
        />
        <ToolbarButton
          title="有序列表"
          active={editor?.isActive('orderedList')}
          disabled={disabled}
          icon={<OrderedListOutlined />}
          onClick={() => editor?.chain().focus().toggleOrderedList().run()}
        />
        <ToolbarButton
          title="待办列表"
          active={editor?.isActive('taskList')}
          disabled={disabled}
          icon={<CheckSquareOutlined />}
          onClick={() => editor?.chain().focus().toggleTaskList().run()}
        />
        <ToolbarButton
          title="引用"
          active={editor?.isActive('blockquote')}
          disabled={disabled}
          icon={<CommentOutlined />}
          onClick={() => editor?.chain().focus().toggleBlockquote().run()}
        />
        <ToolbarButton
          title={calloutActive ? '取消高亮块' : '高亮块'}
          active={calloutActive}
          disabled={disabled}
          icon={<ContainerOutlined />}
          onClick={toggleCalloutBlock}
        />
        {calloutActive ? (
          <>
            <Select
              size="small"
              disabled={disabled}
              value={currentCalloutVariant}
              onChange={(value) => applyCalloutVariant(value as NotebookCalloutVariant)}
              className="w-[72px]"
              options={NOTEBOOK_CALLOUT_VARIANTS.map((item) => ({
                value: item.value,
                label: item.label,
              }))}
            />
            <Input
              size="small"
              disabled={disabled}
              value={currentCalloutTitle}
              placeholder="块标题"
              maxLength={100}
              className="w-[120px]"
              onChange={(event) => applyCalloutTitle(event.target.value)}
            />
            <ToolbarButton
              title={currentCalloutCollapsed ? '展开高亮块' : '折叠高亮块'}
              active={currentCalloutCollapsed}
              disabled={disabled}
              icon={currentCalloutCollapsed ? <RightOutlined /> : <DownOutlined />}
              onClick={toggleCalloutCollapsed}
            />
          </>
        ) : null}
        <ToolbarButton
          title="链接"
          active={editor?.isActive('link')}
          disabled={disabled}
          icon={<LinkOutlined />}
          onClick={setLink}
        />
        <ToolbarButton
          title="笔记链接 [["
          disabled={disabled}
          icon={<FileSearchOutlined />}
          onClick={insertNotebookLinkTrigger}
        />
        <ToolbarButton
          title="插入图片"
          disabled={disabled}
          icon={<PictureOutlined />}
          onClick={onInsertImage}
        />
        <ToolbarButton
          title="导入 Excel"
          disabled={disabled}
          icon={<FileExcelOutlined />}
          onClick={onImportExcel}
        />
        <ToolbarButton
          title="插入空表格"
          disabled={disabled}
          icon={<TableOutlined />}
          onClick={() => setTableModalOpen(true)}
        />
        <ToolbarButton
          title={aiStructuring ? '智能排版中…' : '智能排版（有选区排选区，否则排全文）'}
          disabled={disabled}
          icon={<FormatPainterOutlined />}
          onClick={onAiStructure}
        />
        <NotebookTableToolbar editor={editor} disabled={disabled} />
      </Space>
      <NotebookInsertTableModal
        open={tableModalOpen}
        onCancel={() => setTableModalOpen(false)}
        onSubmit={insertEmptyTable}
      />
    </div>
  );
}
