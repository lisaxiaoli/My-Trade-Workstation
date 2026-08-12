import type { ReactElement } from 'react';
import { Progress, Typography } from 'antd';

export type PromptProcessStage =
  | 'idle'
  | 'receiving'
  | 'extracting'
  | 'formatting'
  | 'success'
  | 'error';

export const PROMPT_PROCESS_STAGE_TEXT: Record<PromptProcessStage, string> = {
  idle: '',
  receiving: '图片已接收，准备识别…',
  extracting: '豆包正在识别截图并模板化，约需 5–20 秒，请稍候',
  formatting: 'AI 正在根据原文自动模板化，请稍候…',
  success: '处理完成，请确认下方内容后保存',
  error: '处理失败，可重新上传或改为粘贴原文',
};

export function isPromptProcessBusy(stage: PromptProcessStage): boolean {
  return (
    stage === 'receiving' || stage === 'extracting' || stage === 'formatting'
  );
}

interface PromptProcessStatusBarProps {
  stage: PromptProcessStage;
}

export function PromptProcessStatusBar({
  stage,
}: PromptProcessStatusBarProps): ReactElement | null {
  if (stage === 'idle') {
    return null;
  }

  const busy = isPromptProcessBusy(stage);

  return (
    <div
      className={`mb-4 rounded-lg px-3 py-3 ${
        stage === 'error'
          ? 'border border-red-200 bg-red-50'
          : stage === 'success'
            ? 'border border-emerald-200 bg-emerald-50'
            : 'border border-sky-200 bg-sky-50'
      }`}
    >
      {busy ? (
        <Progress
          percent={100}
          status="active"
          showInfo={false}
          strokeColor={{ from: '#69b1ff', to: '#1677ff' }}
          className="mb-2"
        />
      ) : null}
      <Typography.Text
        className="text-sm"
        type={stage === 'error' ? 'danger' : undefined}
      >
        {PROMPT_PROCESS_STAGE_TEXT[stage]}
      </Typography.Text>
    </div>
  );
}
