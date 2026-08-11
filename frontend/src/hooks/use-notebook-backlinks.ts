import { useEffect, useState } from 'react';
import { notebookApi } from '@/services/notebook';
import type { NotebookBacklinkItem } from '@/types/api';

interface UseNotebookBacklinksResult {
  items: NotebookBacklinkItem[];
  loading: boolean;
}

export function useNotebookBacklinks(
  notebookId: string | null,
  refreshKey: string | null,
): UseNotebookBacklinksResult {
  const [items, setItems] = useState<NotebookBacklinkItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!notebookId) {
      setItems([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);

    void notebookApi
      .getBacklinks(notebookId)
      .then((result) => {
        if (!cancelled) {
          setItems(
            result.items.map((item) => ({
              ...item,
              snippetParts: item.snippetParts ?? [],
            })),
          );
        }
      })
      .catch(() => {
        if (!cancelled) {
          setItems([]);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [notebookId, refreshKey]);

  return { items, loading };
}
