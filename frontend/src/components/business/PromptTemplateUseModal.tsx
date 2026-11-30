import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import {
  Alert,
  Button,
  Form,
  Input,
  Modal,
  Space,
  Typography,
  message,
} from 'antd';
import { CopyOutlined } from '@ant-design/icons';
import type { TextAreaRef } from 'antd/es/input/TextArea';
import { renderPromptTemplate } from '@/lib/format-prompt-template';
import type {
  PromptTemplate,
  PromptTemplateVariable,
} from '@/types/api';

interface PromptTemplateUseModalProps {
  open: boolean;
  item: PromptTemplate | null;
  onCancel: () => void;
}

interface TemplateCapsulesProps {
  templateBody: string;
  variables: PromptTemplateVariable[];
  onVariableClick: (key: string) => void;
}

const PLACEHOLDER_RE = /\{\{\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*\}\}/g;

function TemplateCapsules({
  templateBody,
  variables,
  onVariableClick,
}: TemplateCapsulesProps): ReactElement {
  const variableMap = useMemo(
    () => new Map(variables.map((variable) => [variable.key, variable])),
    [variables],
  );
  const parts: ReactNode[] = [];
  let cursor = 0;
  let match: RegExpExecArray | null;

  PLACEHOLDER_RE.lastIndex = 0;
  while ((match = PLACEHOLDER_RE.exec(templateBody)) !== null) {
    if (match.index > cursor) {
      parts.push(templateBody.slice(cursor, match.index));
    }

    const key = match[1];
    const variable = variableMap.get(key);
    parts.push(
      <button
        key={`${key}-${match.index}`}
        type="button"
        className="mx-0.5 inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-sm font-medium text-blue-700 transition-colors hover:border-blue-400 hover:bg-blue-100"
        title={`填写变量：${variable?.label ?? key}`}
        onClick={() => onVariableClick(key)}
      >
        {variable?.label ?? key}
      </button>,
    );
    cursor = match.index + match[0].length;
  }

  if (cursor < templateBody.length) {
    parts.push(templateBody.slice(cursor));
  }

  return (
    <div className="min-h-24 whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm leading-7 text-slate-700">
      {parts}
    </div>
  );
}

export function PromptTemplateUseModal({
  open,
  item,
  onCancel,
}: PromptTemplateUseModalProps): ReactElement {
  const [values, setValues] = useState<Record<string, string>>({});
  const [resultText, setResultText] = useState('');
  const [needsApply, setNeedsApply] = useState(false);
  const inputRefs = useRef<Record<string, TextAreaRef | null>>({});

  useEffect(() => {
    if (!open || !item) {
      return;
    }

    const initialValues: Record<string, string> = {};
    for (const variable of item.variables) {
      initialValues[variable.key] = '';
    }
    setValues(initialValues);
    setResultText(item.templateBody);
    setNeedsApply(item.variables.length > 0);
    inputRefs.current = {};
  }, [open, item]);

  const filledCount = useMemo(
    () =>
      item?.variables.filter(
        (variable) => (values[variable.key] ?? '').trim().length > 0,
      ).length ?? 0,
    [item, values],
  );

  const missingVariables = useMemo(
    () =>
      item?.variables.filter(
        (variable) => (values[variable.key] ?? '').trim().length === 0,
      ) ?? [],
    [item, values],
  );

  const updateVariable = (key: string, value: string): void => {
    setValues((previous) => ({
      ...previous,
      [key]: value,
    }));
    setNeedsApply(true);
  };

  const focusVariable = (key: string): void => {
    const input = inputRefs.current[key];
    input?.focus();
    input?.resizableTextArea?.textArea.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
    });
  };

  const fillSamples = (): void => {
    if (!item) {
      return;
    }
    const next: Record<string, string> = {};
    for (const variable of item.variables) {
      next[variable.key] = variable.sample ?? '';
    }
    setValues(next);
    setNeedsApply(true);
  };

  const clearValues = (): void => {
    if (!item) {
      return;
    }
    const next: Record<string, string> = {};
    for (const variable of item.variables) {
      next[variable.key] = '';
    }
    setValues(next);
    setNeedsApply(true);
  };

  const applyVariables = (): void => {
    if (!item) {
      return;
    }
    setResultText(renderPromptTemplate(item.templateBody, values));
    setNeedsApply(false);
    message.success('变量已套用到最终提示词');
  };

  const copyResult = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(resultText);
      message.success('已复制最终提示词');
    } catch {
      message.error('复制失败，请手动选择文本复制');
    }
  };

  const handleCopy = (): void => {
    if (needsApply && item && item.variables.length > 0) {
      message.warning('变量有变更，请先点击“套用变量”');
      return;
    }

    if (missingVariables.length === 0) {
      void copyResult();
      return;
    }

    Modal.confirm({
      title: '仍有变量未填写',
      content: `未填写：${missingVariables
        .map((variable) => variable.label)
        .join('、')}。是否仍然复制？`,
      okText: '仍然复制',
      cancelText: '返回填写',
      onOk: () => copyResult(),
    });
  };

  return (
    <Modal
      title={item ? `使用：${item.title}` : '使用模板'}
      open={open}
      onCancel={onCancel}
      footer={[
        <Button key="cancel" onClick={onCancel}>
          关闭
        </Button>,
        item && item.variables.length > 0 ? (
          <Button
            key="apply"
            type={needsApply ? 'primary' : 'default'}
            onClick={applyVariables}
          >
            {needsApply ? '套用变量' : '重新套用'}
          </Button>
        ) : null,
        <Button
          key="copy"
          type="primary"
          icon={<CopyOutlined />}
          onClick={handleCopy}
        >
          复制最终提示词
        </Button>,
      ]}
      width={960}
      destroyOnClose
    >
      {!item ? null : (
        <div className="mt-2 space-y-4">
          <div>
            <Typography.Text strong className="mb-2 block">
              模板正文
            </Typography.Text>
            <Typography.Text type="secondary" className="mb-2 block text-xs">
              点击蓝色变量胶囊，可跳转到对应输入框
            </Typography.Text>
            <TemplateCapsules
              templateBody={item.templateBody}
              variables={item.variables}
              onVariableClick={focusVariable}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <Typography.Text strong>
                  填写变量
                  {item.variables.length > 0 ? (
                    <Typography.Text type="secondary" className="ml-2 text-xs">
                      {filledCount}/{item.variables.length}
                    </Typography.Text>
                  ) : null}
                </Typography.Text>
                {item.variables.length > 0 ? (
                  <Space size={4}>
                    <Button size="small" type="link" onClick={fillSamples}>
                      填入示例
                    </Button>
                    <Button size="small" type="link" onClick={clearValues}>
                      清空
                    </Button>
                  </Space>
                ) : null}
              </div>

              {item.variables.length === 0 ? (
                <Typography.Text type="secondary">
                  该模板无变量，可直接编辑并复制最终提示词
                </Typography.Text>
              ) : (
                <Form layout="vertical">
                  {item.variables.map((variable) => (
                    <Form.Item
                      key={variable.key}
                      label={
                        <span>
                          {variable.label}
                          <Typography.Text
                            type="secondary"
                            className="ml-2 font-mono text-xs"
                          >
                            {`{{${variable.key}}}`}
                          </Typography.Text>
                        </span>
                      }
                      className="mb-3"
                    >
                      <Input.TextArea
                        ref={(instance) => {
                          inputRefs.current[variable.key] = instance;
                        }}
                        rows={2}
                        value={values[variable.key] ?? ''}
                        placeholder={
                          variable.sample
                            ? `示例：${variable.sample}`
                            : `请输入${variable.label}`
                        }
                        onChange={(event) =>
                          updateVariable(variable.key, event.target.value)
                        }
                      />
                    </Form.Item>
                  ))}
                </Form>
              )}
            </div>

            <div>
              <Typography.Text strong className="mb-2 block">
                最终提示词
              </Typography.Text>
              {needsApply && item.variables.length > 0 ? (
                <Alert
                  type="warning"
                  showIcon
                  className="mb-2"
                  message="变量已变更，请点击“套用变量”更新最终提示词"
                />
              ) : null}
              <Input.TextArea
                rows={18}
                value={resultText}
                className="font-mono text-sm"
                onChange={(event) => setResultText(event.target.value)}
              />
              <Typography.Text type="secondary" className="mt-1 block text-xs">
                套用变量后仍可在这里微调；重新套用会覆盖手动修改
              </Typography.Text>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
