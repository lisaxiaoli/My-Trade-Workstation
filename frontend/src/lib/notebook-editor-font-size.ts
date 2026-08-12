/** 笔记本编辑器本地偏好 storage key */
export const NOTEBOOK_EDITOR_PREFS_KEY = 'notebook-editor-prefs';

/** 默认全局正文字号（px） */
export const NOTEBOOK_DEFAULT_BODY_FONT_SIZE = 15;

/** 全局正文字号可选值 */
export const NOTEBOOK_BODY_FONT_SIZE_OPTIONS: ReadonlyArray<{
  label: string;
  value: number;
}> = [
  { label: '12', value: 12 },
  { label: '13', value: 13 },
  { label: '14', value: 14 },
  { label: '15', value: 15 },
  { label: '16', value: 16 },
  { label: '18', value: 18 },
  { label: '20', value: 20 },
];

/** 选区字号预设（Tiptap textStyle.fontSize） */
export const NOTEBOOK_SELECTION_FONT_SIZE_OPTIONS: ReadonlyArray<{
  label: string;
  value: string;
}> = [
  { label: '默认', value: '' },
  { label: '12', value: '12px' },
  { label: '13', value: '13px' },
  { label: '14', value: '14px' },
  { label: '15', value: '15px' },
  { label: '16', value: '16px' },
  { label: '18', value: '18px' },
  { label: '20', value: '20px' },
  { label: '24', value: '24px' },
];

export interface NotebookEditorPrefs {
  bodyFontSize: number;
}

const BODY_FONT_SIZE_SET = new Set(
  NOTEBOOK_BODY_FONT_SIZE_OPTIONS.map((item) => item.value),
);

export function normalizeBodyFontSize(value: unknown): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (BODY_FONT_SIZE_SET.has(num)) {
    return num;
  }
  return NOTEBOOK_DEFAULT_BODY_FONT_SIZE;
}

export function loadNotebookEditorPrefs(): NotebookEditorPrefs {
  if (typeof window === 'undefined') {
    return { bodyFontSize: NOTEBOOK_DEFAULT_BODY_FONT_SIZE };
  }
  try {
    const raw = window.localStorage.getItem(NOTEBOOK_EDITOR_PREFS_KEY);
    if (!raw) {
      return { bodyFontSize: NOTEBOOK_DEFAULT_BODY_FONT_SIZE };
    }
    const parsed = JSON.parse(raw) as Partial<NotebookEditorPrefs>;
    return {
      bodyFontSize: normalizeBodyFontSize(parsed.bodyFontSize),
    };
  } catch {
    return { bodyFontSize: NOTEBOOK_DEFAULT_BODY_FONT_SIZE };
  }
}

export function saveNotebookEditorPrefs(prefs: NotebookEditorPrefs): void {
  if (typeof window === 'undefined') {
    return;
  }
  window.localStorage.setItem(
    NOTEBOOK_EDITOR_PREFS_KEY,
    JSON.stringify({
      bodyFontSize: normalizeBodyFontSize(prefs.bodyFontSize),
    }),
  );
}
