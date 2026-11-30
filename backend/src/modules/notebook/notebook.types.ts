export interface NotebookTagSummary {
  id: string;
  name: string;
  type: string;
  color: string;
  sort: number;
}

export interface NotebookFolderSummary {
  id: string;
  name: string;
  color: string;
}

export interface NotebookDetail {
  id: string;
  title: string;
  content: Record<string, unknown>;
  plainText: string;
  isPinned: boolean;
  folderId: string | null;
  folder: NotebookFolderSummary | null;
  createdAt: Date;
  updatedAt: Date;
  tags: NotebookTagSummary[];
}

export interface NotebookHeadingItem {
  id: string;
  title: string;
  level: number;
}

export interface NotebookHeadingListResult {
  notebookId: string;
  notebookTitle: string;
  items: NotebookHeadingItem[];
}

export interface NotebookListItem {
  id: string;
  title: string;
  plainText: string;
  isPinned: boolean;
  folderId: string | null;
  folder: NotebookFolderSummary | null;
  createdAt: Date;
  updatedAt: Date;
  tags: NotebookTagSummary[];
}

export interface NotebookListResult {
  items: NotebookListItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface NotebookBacklinkItem {
  id: string;
  title: string;
  snippet: string;
  snippetParts: Array<{ text: string; highlight: boolean }>;
  updatedAt: Date;
}

export interface NotebookBacklinkListResult {
  items: NotebookBacklinkItem[];
}

export interface NotebookGraphNode {
  id: string;
  title: string;
  isPinned: boolean;
  folderId: string | null;
  folderName: string | null;
  folderColor: string | null;
  snippet: string;
}

export interface NotebookGraphEdge {
  fromId: string;
  toId: string;
}

export interface NotebookGraphResult {
  nodes: NotebookGraphNode[];
  edges: NotebookGraphEdge[];
}
