import { useEffect, useRef, useState, type ReactElement } from 'react';
import {
  Button,
  Form,
  Input,
  Modal,
  Select,
  Tooltip,
  Typography,
  message,
} from 'antd';
import { PlusOutlined, ThunderboltOutlined } from '@ant-design/icons';
import type { UploadFile } from 'antd/es/upload/interface';
import {
  formatPromptToTemplate,
  markSelectionAsVariable,
  removeVariable,
  renameVariableKey,
} from '@/lib/format-prompt-template';
import { promptTemplateApi } from '@/services/prompt-template';
import { PromptTemplateVariablesEditor } from '@/components/business/PromptTemplateVariablesEditor';
import {
  isPromptProcessBusy,
  PromptProcessStatusBar,
  type PromptProcessStage,
} from '@/components/business/PromptProcessStatusBar';
import { PromptTemplateImageUpload } from '@/components/business/PromptTemplateImageUpload';
import type {
  CreatePromptTemplateDto,
  ExtractedPromptTemplate,
  PromptTemplate,
  PromptTemplateVariable,
  Tag,
} from '@/types/api';

interface PromptTemplateFormModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  initial?: PromptTemplate | null;
  tags: Tag[];
  confirmLoading: boolean;
  createdCategoryId?: string | null;
  onCancel: () => void;
  onSubmit: (dto: CreatePromptTemplateDto) => Promise<boolean>;
  onRequestCreateCategory: () => void;
  onConsumedCreatedCategory?: () => void;
}

interface FormValues {
  title: string;
  tagId: string;
  sourceText: string;
}

interface TextSelection {
  start: number;
  end: number;
}

export function PromptTemplateFormModal({
  open,
  mode,
  initial,
  tags,
  confirmLoading,
  createdCategoryId,
  onCancel,
  onSubmit,
  onRequestCreateCategory,
  onConsumedCreatedCategory,
}: PromptTemplateFormModalProps): ReactElement {
  const [form] = Form.useForm<FormValues>();
  const sourceTextWatch = Form.useWatch('sourceText', form) ?? '';
  const [templateBody, setTemplateBody] = useState('');
  const [variables, setVariables] = useState<PromptTemplateVariable[]>([]);
  const [selection, setSelection] = useState<TextSelection | null>(null);
  const [processStage, setProcessStage] = useState<PromptProcessStage>('idle');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const busyRef = useRef(false);

  const isBusy = isPromptProcessBusy(processStage);
  const hasSourceText = sourceTextWatch.trim().length > 0;

  useEffect(() => {
    if (!open) {
      return;
    }
    busyRef.current = false;
    setProcessStage('idle');
    if (mode === 'edit' && initial) {
      form.setFieldsValue({
        title: initial.title,
        tagId: initial.tagId,
        sourceText: initial.sourceText,
      });
      setTemplateBody(initial.templateBody);
      setVariables(initial.variables);
    } else {
      form.setFieldsValue({
        title: '',
        tagId: undefined,
        sourceText: '',
      });
      setTemplateBody('');
      setVariables([]);
    }
    setSelection(null);
    setFileList([]);
    setPreviewUrl((prev) => {
      if (prev) {
        URL.revokeObjectURL(prev);
      }
      return null;
    });
  }, [open, mode, initial, form]);

  useEffect(() => {
    if (!open || !createdCategoryId) {
      return;
    }
    form.setFieldValue('tagId', createdCategoryId);
    onConsumedCreatedCategory?.();
  }, [open, createdCategoryId, form, onConsumedCreatedCategory]);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const applyExtracted = (result: ExtractedPromptTemplate): void => {
    form.setFieldsValue({
      title: result.titleSuggestion || form.getFieldValue('title'),
      sourceText: result.sourceText,
    });
    setTemplateBody(result.templateBody);
    setVariables(result.variables);
  };

  const handleExtractImage = async (file: File): Promise<void> => {
    if (busyRef.current) {
      message.info('正在识别中，请稍候…');
      return;
    }
    busyRef.current = true;
    setProcessStage('extracting');
    try {
      const result = await promptTemplateApi.extractFromImage(file);
      applyExtracted(result);
      setProcessStage('success');
      message.success(
        `已自动提取并模板化（${result.variables.length} 个变量），请确认后保存`,
      );
    } catch (error: unknown) {
      setProcessStage('error');
      message.error(error instanceof Error ? error.message : '图片识别失败');
    } finally {
      busyRef.current = false;
    }
  };

  const handleFileReady = (file: File, url: string): void => {
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return url;
    });
    setFileList([{ uid: file.uid, name: file.name, status: 'uploading', url }]);
    void handleExtractImage(file).finally(() => {
      setFileList((prev) =>
        prev.map((item) =>
          item.uid === file.uid ? { ...item, status: 'done' } : item,
        ),
      );
    });
  };

  const handleFormatRule = (): void => {
    if (isBusy) {
      message.info('正在处理中，请稍候…');
      return;
    }
    const sourceText = (form.getFieldValue('sourceText') as string | undefined) ?? '';
    if (!sourceText.trim()) {
      message.warning('请先上传截图或粘贴原始提示词');
      return;
    }
    const result = formatPromptToTemplate(sourceText);
    setTemplateBody(result.templateBody);
    setVariables(result.variables);
    if (result.variables.length === 0) {
      message.info('未识别到可替换片段，可手动框选文本标为变量');
    } else {
      message.success(`已识别 ${result.variables.length} 个变量`);
    }
  };

  const handleFormatAi = async (): Promise<void> => {
    if (busyRef.current) {
      message.info('正在处理中，请稍候…');
      return;
    }
    const sourceText = (form.getFieldValue('sourceText') as string | undefined) ?? '';
    if (!sourceText.trim()) {
      message.warning('请先上传截图或粘贴原始提示词');
      return;
    }
    busyRef.current = true;
    setProcessStage('formatting');
    try {
      const result = await promptTemplateApi.autoFormat({ sourceText });
      applyExtracted(result);
      setProcessStage('success');
      message.success(`AI 已模板化（${result.variables.length} 个变量）`);
    } catch (error: unknown) {
      setProcessStage('error');
      const msg = error instanceof Error ? error.message : 'AI 模板化失败';
      message.error(msg);
    } finally {
      busyRef.current = false;
    }
  };

  const handleMarkSelection = (): void => {
    if (isBusy) {
      message.info('正在处理中，请稍候…');
      return;
    }
    if (!selection || selection.start >= selection.end) {
      message.warning('请先在模板正文中选中要替换的文本');
      return;
    }
    const result = markSelectionAsVariable(
      templateBody,
      selection.start,
      selection.end,
      variables,
    );
    if (!result) {
      message.warning('请选中 2–80 字的文本后再标记');
      return;
    }
    setTemplateBody(result.templateBody);
    setVariables(result.variables);
    setSelection(null);
    message.success('已标为变量');
  };

  const handleRemoveVariable = (key: string): void => {
    const result = removeVariable(templateBody, variables, key);
    setTemplateBody(result.templateBody);
    setVariables(result.variables);
  };

  const handleRenameKey = (oldKey: string, newKey: string): void => {
    const trimmed = newKey.trim();
    if (!trimmed || trimmed === oldKey) {
      return;
    }
    const result = renameVariableKey(templateBody, variables, oldKey, trimmed);
    if (!result) {
      message.error('变量 key 无效或与已有 key 冲突');
      return;
    }
    setTemplateBody(result.templateBody);
    setVariables(result.variables);
  };

  const handleLabelChange = (key: string, label: string): void => {
    setVariables((prev) =>
      prev.map((item) => (item.key === key ? { ...item, label } : item)),
    );
  };

  const handleSampleChange = (key: string, sample: string): void => {
    setVariables((prev) =>
      prev.map((item) =>
        item.key === key
          ? { ...item, sample: sample.trim() ? sample : undefined }
          : item,
      ),
    );
  };

  const handleCancel = (): void => {
    if (isBusy) {
      message.info('正在处理中，请稍候完成后再关闭');
      return;
    }
    onCancel();
  };

  const handleOk = async (): Promise<void> => {
    if (isBusy) {
      message.info('正在处理中，请稍候…');
      return;
    }
    try {
      const values = await form.validateFields();
      if (!templateBody.trim()) {
        message.warning('请先上传图片识别，或点击「AI 自动模板化」');
        return;
      }
      if (variables.some((item) => !item.label.trim())) {
        message.warning('请填写所有变量名称');
        return;
      }

      const dto: CreatePromptTemplateDto = {
        title: values.title.trim(),
        tagId: values.tagId,
        sourceText: values.sourceText.trim(),
        templateBody,
        variables: variables.map((item) => ({
          key: item.key,
          label: item.label.trim(),
          ...(item.sample?.trim() ? { sample: item.sample.trim() } : {}),
        })),
      };

      await onSubmit(dto);
    } catch {
      // ignore validate
    }
  };

  const aiButton = (
    <Button
      type="primary"
      icon={<ThunderboltOutlined />}
      loading={processStage === 'formatting'}
      disabled={isBusy || !hasSourceText}
      onClick={() => void handleFormatAi()}
    >
      {processStage === 'formatting' ? '模板化中…' : 'AI 自动模板化'}
    </Button>
  );

  return (
    <Modal
      title={mode === 'create' ? '新建提示词模板' : '编辑提示词模板'}
      open={open}
      onCancel={handleCancel}
      onOk={() => void handleOk()}
      confirmLoading={confirmLoading}
      okButtonProps={{ disabled: isBusy }}
      cancelButtonProps={{ disabled: isBusy }}
      maskClosable={!isBusy}
      keyboard={!isBusy}
      destroyOnClose
      okText={mode === 'create' ? '创建' : '保存'}
      cancelText="取消"
      width={840}
    >
      <Form form={form} layout="vertical" className="mt-4" disabled={isBusy}>
        {mode === 'create' ? (
          <Form.Item>
            <PromptTemplateImageUpload
              fileList={fileList}
              isBusy={isBusy}
              onFileReady={handleFileReady}
              onRemove={() => {
                setFileList([]);
                setPreviewUrl((prev) => {
                  if (prev) {
                    URL.revokeObjectURL(prev);
                  }
                  return null;
                });
                if (processStage === 'error' || processStage === 'success') {
                  setProcessStage('idle');
                }
              }}
            />
          </Form.Item>
        ) : null}

        <PromptProcessStatusBar stage={processStage} />

        <Form.Item
          name="title"
          label="标题"
          rules={[{ required: true, message: '请输入标题' }]}
        >
          <Input placeholder="例如：询盘礼貌回复" maxLength={200} />
        </Form.Item>

        <Form.Item
          name="tagId"
          label="分类"
          rules={[{ required: true, message: '请选择分类' }]}
        >
          <Select
            placeholder="请选择分类"
            optionLabelProp="label"
            options={tags.map((tag) => ({
              value: tag.id,
              label: (
                <span className="inline-flex items-center gap-2">
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: tag.color }}
                  />
                  {tag.name}
                </span>
              ),
            }))}
            dropdownRender={(menu) => (
              <>
                {menu}
                <div className="border-t border-neutral-200 p-2">
                  <Button
                    type="dashed"
                    block
                    icon={<PlusOutlined />}
                    disabled={isBusy}
                    onClick={onRequestCreateCategory}
                  >
                    新建分类（可选马卡龙色）
                  </Button>
                </div>
              </>
            )}
          />
        </Form.Item>

        <Form.Item
          name="sourceText"
          label="原始提示词"
          rules={[{ required: true, message: '请粘贴原始提示词或上传图片' }]}
        >
          <Input.TextArea
            rows={5}
            placeholder="可粘贴原文；或上传图片后由 AI 自动填入"
          />
        </Form.Item>

        <div className="mb-4 flex flex-wrap gap-2">
          {!hasSourceText && !isBusy ? (
            <Tooltip title="请先上传截图或粘贴原始提示词"><span>{aiButton}</span></Tooltip>
          ) : (
            aiButton
          )}
          <Button disabled={isBusy || !hasSourceText} onClick={handleFormatRule}>
            规则格式化
          </Button>
          <Button disabled={isBusy} onClick={handleMarkSelection}>
            将选中文本标为变量
          </Button>
        </div>

        <Form.Item label="模板正文" required>
          <Input.TextArea
            rows={6}
            value={templateBody}
            disabled={isBusy}
            onChange={(e) => {
              setTemplateBody(e.target.value);
              const target = e.target;
              setSelection({
                start: target.selectionStart,
                end: target.selectionEnd,
              });
            }}
            onSelect={(e) => {
              const target = e.currentTarget;
              setSelection({
                start: target.selectionStart,
                end: target.selectionEnd,
              });
            }}
            placeholder="上传图片或点击「AI 自动模板化」后在此微调 {{变量}}"
          />
          <Typography.Text type="secondary" className="text-xs">
            在模板正文中框选文本后点「将选中文本标为变量」可补标
          </Typography.Text>
        </Form.Item>

        <Form.Item label={`变量（${variables.length}）`}>
          <div className={isBusy ? 'pointer-events-none opacity-60' : undefined}>
            <PromptTemplateVariablesEditor
              variables={variables}
              onRenameKey={handleRenameKey}
              onLabelChange={handleLabelChange}
              onSampleChange={handleSampleChange}
              onRemove={handleRemoveVariable}
            />
          </div>
        </Form.Item>
      </Form>
    </Modal>
  );
}
