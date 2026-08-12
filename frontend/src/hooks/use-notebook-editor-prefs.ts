import { useCallback, useState } from 'react';
import {
  loadNotebookEditorPrefs,
  normalizeBodyFontSize,
  saveNotebookEditorPrefs,
  type NotebookEditorPrefs,
} from '@/lib/notebook-editor-font-size';

export function useNotebookEditorPrefs(): {
  bodyFontSize: number;
  setBodyFontSize: (size: number) => void;
} {
  const [prefs, setPrefs] = useState<NotebookEditorPrefs>(() => loadNotebookEditorPrefs());

  const setBodyFontSize = useCallback((size: number) => {
    const next: NotebookEditorPrefs = {
      bodyFontSize: normalizeBodyFontSize(size),
    };
    setPrefs(next);
    saveNotebookEditorPrefs(next);
  }, []);

  return {
    bodyFontSize: prefs.bodyFontSize,
    setBodyFontSize,
  };
}
