export interface NotebookFolderItem {
  id: string;
  name: string;
  color: string;
  parentId: string | null;
  sort: number;
  notebookCount: number;
  createdAt: Date;
  updatedAt: Date;
}
