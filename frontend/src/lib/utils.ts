import dayjs from 'dayjs';

/** 将 ISO 日期格式化为可读字符串 */
export function formatDate(
  value: string | Date | null | undefined,
  pattern = 'YYYY-MM-DD HH:mm',
): string {
  if (!value) {
    return '-';
  }
  return dayjs(value).format(pattern);
}
