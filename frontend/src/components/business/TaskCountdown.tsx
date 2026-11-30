import type { ReactElement } from 'react';
import {
  COUNTDOWN_TONE_CLASS,
  formatTaskCountdown,
  getRemainingMs,
} from '@/lib/task-countdown';

interface TaskCountdownProps {
  dueAt: string;
  nowMs: number;
}

export function TaskCountdown({ dueAt, nowMs }: TaskCountdownProps): ReactElement {
  const view = formatTaskCountdown(getRemainingMs(dueAt, nowMs));

  return (
    <span
      className={`ml-1.5 text-[11px] font-normal tabular-nums ${COUNTDOWN_TONE_CLASS[view.tone]}`}
      aria-label={`倒计时 ${view.text}`}
    >
      {view.text}
    </span>
  );
}
