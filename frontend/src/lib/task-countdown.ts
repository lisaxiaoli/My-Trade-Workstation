/** 任务截止倒计时：纯数字文案 + 状态色，无审判感措辞 */

const MS_SECOND = 1000;
const MS_MINUTE = 60 * MS_SECOND;
const MS_HOUR = 60 * MS_MINUTE;
const MS_DAY = 24 * MS_HOUR;

export type CountdownTone = 'muted' | 'warn' | 'urgent';

export interface CountdownView {
  text: string;
  tone: CountdownTone;
}

export function getRemainingMs(dueAt: string, nowMs: number): number {
  return Math.max(0, new Date(dueAt).getTime() - nowMs);
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/** 根据剩余毫秒生成展示文案与色档 */
export function formatTaskCountdown(remainingMs: number): CountdownView {
  const ms = Math.max(0, remainingMs);

  if (ms <= 0) {
    return { text: '00:00:00', tone: 'muted' };
  }

  if (ms > MS_DAY) {
    const totalHours = Math.floor(ms / MS_HOUR);
    const days = Math.floor(totalHours / 24);
    const hours = totalHours % 24;
    const text = hours > 0 ? `${days}d ${hours}h` : `${days}d`;
    return { text, tone: 'muted' };
  }

  const hours = Math.floor(ms / MS_HOUR);
  const minutes = Math.floor((ms % MS_HOUR) / MS_MINUTE);
  const seconds = Math.floor((ms % MS_MINUTE) / MS_SECOND);
  const text = `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`;

  if (ms <= 10 * MS_MINUTE) {
    return { text, tone: 'urgent' };
  }
  if (ms <= MS_HOUR) {
    return { text, tone: 'warn' };
  }
  return { text, tone: 'muted' };
}

export const COUNTDOWN_TONE_CLASS: Record<CountdownTone, string> = {
  muted: 'text-[#86868b]',
  warn: 'text-[#ff9f0a]',
  urgent: 'text-[#ff3b30]',
};
