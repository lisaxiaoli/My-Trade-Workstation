/** 统一分页响应 */
export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

/** 分页查询参数 */
export interface PaginationQuery {
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

// ========== 标签 ==========

export interface Tag {
  id: string;
  name: string;
  type: string;
  color: string;
  sort: number;
  createdAt: string;
}

export interface CreateTagDto {
  name: string;
  type: string;
  color?: string;
  sort?: number;
}

export interface UpdateTagDto {
  name?: string;
  color?: string;
  sort?: number;
}

// ========== 检查清单 ==========

export interface ChecklistCheckPoint {
  text: string;
  /** 关键要点；每个字段最多 2 条 */
  important: boolean;
}

export interface Checklist {
  id: string;
  tagId: string;
  moduleName: string;
  fieldName: string;
  checkPoints: ChecklistCheckPoint[];
  createdAt: string;
  tag: Tag;
}

export interface ChecklistFieldDto {
  fieldName: string;
  checkPoints: ChecklistCheckPoint[];
}

export interface UpdateChecklistFieldDto extends ChecklistFieldDto {
  id?: string;
}

export interface CreateChecklistDto {
  tagId: string;
  moduleName: string;
  fields: ChecklistFieldDto[];
}

export interface UpdateChecklistModuleDto {
  originalTagId: string;
  originalModuleName: string;
  tagId: string;
  moduleName: string;
  fields: UpdateChecklistFieldDto[];
}

export interface DeleteModuleDto {
  moduleName: string;
  tagId?: string;
}

export interface ChecklistQuery {
  tagId?: string;
}

// ========== 供应商 ==========

export interface Supplier {
  id: string;
  name: string;
  contactName: string | null;
  contactPhone: string | null;
  email: string | null;
  country: string | null;
  remark: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSupplierDto {
  name: string;
  contactName?: string;
  contactPhone?: string;
  email?: string;
  country?: string;
  remark?: string;
}

// ========== 评估 ==========

export interface Assessment {
  id: string;
  supplierId: string;
  title: string;
  score: number | null;
  status: string;
  remark: string | null;
  assessedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateAssessmentDto {
  supplierId: string;
  title: string;
  score?: number;
  status?: string;
  remark?: string;
  assessedAt?: string;
}

// ========== 日历任务 ==========

export type CalendarTaskPriority = 'p0' | 'p1' | 'p2' | 'p3';
export type CalendarTaskStatus = 'pending' | 'done';

export interface CalendarTask {
  id: string;
  title: string;
  remark: string | null;
  taskDate: string;
  dueAt: string;
  priority: CalendarTaskPriority;
  status: CalendarTaskStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCalendarTaskDto {
  title: string;
  remark?: string;
  taskDate: string;
  dueAt: string;
  priority: CalendarTaskPriority;
}

export interface UpdateCalendarTaskDto {
  title?: string;
  remark?: string;
  taskDate?: string;
  dueAt?: string;
  priority?: CalendarTaskPriority;
  status?: CalendarTaskStatus;
}

export interface CalendarTaskQuery {
  start: string;
  end: string;
}

// ========== 节日 ==========

export interface Holiday {
  id: string;
  country: string;
  date: string;
  name: string;
  type: string;
  source: string;
}

export interface HolidayQuery {
  countries: string;
  start: string;
  end: string;
  mode?: 'workday' | 'all';
}

export interface SyncHolidayDto {
  country?: string;
  year?: number;
}

export interface SyncHolidayResult {
  country: string;
  year: number;
  upserted: number;
}

export interface HolidayPreference {
  countries: string[];
  activeCountry: string | null;
  updatedAt: string;
}

export interface UpdateHolidayPreferenceDto {
  countries: string[];
  activeCountry?: string | null;
}

export interface SaveHolidayPreferenceResult {
  preference: HolidayPreference;
  syncResults: SyncHolidayResult[];
}

// ========== 待办 ==========

export interface Todo {
  id: string;
  title: string;
  content: string | null;
  status: string;
  dueAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTodoDto {
  title: string;
  content?: string;
  status?: string;
  dueAt?: string;
}

// ========== 笔记本 ==========

/** Tiptap 文档 JSON（根节点 type=doc） */
export type TiptapDoc = Record<string, unknown>;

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

export interface NotebookFolder {
  id: string;
  name: string;
  color: string;
  parentId: string | null;
  sort: number;
  notebookCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface NotebookListItem {
  id: string;
  title: string;
  plainText: string;
  isPinned: boolean;
  folderId: string | null;
  folder: NotebookFolderSummary | null;
  createdAt: string;
  updatedAt: string;
  tags: NotebookTagSummary[];
}

export interface NotebookDetail {
  id: string;
  title: string;
  content: TiptapDoc;
  plainText: string;
  isPinned: boolean;
  folderId: string | null;
  folder: NotebookFolderSummary | null;
  createdAt: string;
  updatedAt: string;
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

/** 笔记本智能排版（豆包）响应 */
export interface NotebookAiStructureResult {
  markdown: string;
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
  updatedAt: string;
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

export interface EnsureNotebookByTitleDto {
  title: string;
  folderId?: string | null;
}

export interface NotebookQuery {
  page?: number;
  pageSize?: number;
  keyword?: string;
  tagId?: string;
  folderId?: string;
  sortBy?: 'updatedAt' | 'createdAt' | 'title';
  sortOrder?: 'asc' | 'desc';
}

export interface CreateNotebookDto {
  title: string;
  content?: TiptapDoc;
  tagIds?: string[];
  isPinned?: boolean;
  folderId?: string | null;
}

export interface UpdateNotebookDto {
  title?: string;
  content?: TiptapDoc;
  tagIds?: string[];
  isPinned?: boolean;
  folderId?: string | null;
  expectedUpdatedAt?: string;
}

export interface CreateNotebookFolderDto {
  name: string;
  color?: string;
  sort?: number;
}

export interface UpdateNotebookFolderDto {
  name?: string;
  color?: string;
  sort?: number;
}

export interface UploadImageResult {
  url: string;
  filename: string;
  originalName: string;
  size: number;
  mimeType: string;
}

// ========== 外贸资讯 ==========

export type TradeNewsTopic =
  | 'packaging'
  | 'customs'
  | 'inspection'
  | 'tariff'
  | 'sanction'
  | 'trade-remedy'
  | 'logistics'
  | 'policy'
  | 'other';

export type TradeNewsSourceCode =
  | 'us-commerce-news'
  | 'us-ita-tradeology'
  | 'eu-trade-news'
  | 'cn-china-briefing'
  | 'wto-news'
  | 'cn-cacs'
  | 'gnews';

export interface TradeNews {
  id: string;
  source: string;
  title: string;
  summary: string | null;
  url: string;
  topic: string;
  publishedAt: string | null;
  fetchedAt: string;
}

export interface TradeNewsQuery extends PaginationQuery {
  topic?: string;
  source?: string;
  keyword?: string;
  start?: string;
  end?: string;
  sortBy?: 'publishedAt' | 'fetchedAt';
}

export interface TradeNewsMetaOption {
  value: string;
  label: string;
}

export interface TradeNewsMeta {
  topics: TradeNewsMetaOption[];
  sources: TradeNewsMetaOption[];
}

export interface TradeNewsSourceResult {
  fetched: number;
  inserted: number;
  skipped: number;
  filtered: number;
  error?: string;
}

export type TradeNewsSyncSummary = Record<string, TradeNewsSourceResult>;

export interface TradeNewsSyncLog {
  id: string;
  trigger: string;
  startedAt: string;
  finishedAt: string | null;
  status: string;
  summary: TradeNewsSyncSummary;
}

export interface SyncTradeNewsDto {
  sources?: TradeNewsSourceCode[];
}

// ========== 提示词模板 ==========

export interface PromptTemplateVariable {
  key: string;
  label: string;
  sample?: string;
}

export interface PromptTemplate {
  id: string;
  title: string;
  sourceText: string;
  templateBody: string;
  variables: PromptTemplateVariable[];
  tagId: string;
  createdAt: string;
  updatedAt: string;
  tag: Tag;
}

export interface CreatePromptTemplateDto {
  title: string;
  sourceText: string;
  templateBody: string;
  variables: PromptTemplateVariable[];
  tagId: string;
}

export interface UpdatePromptTemplateDto {
  title?: string;
  sourceText?: string;
  templateBody?: string;
  variables?: PromptTemplateVariable[];
  tagId?: string;
}

export interface PromptTemplateQuery {
  tagId?: string;
}

export interface ExtractedPromptTemplate {
  titleSuggestion: string;
  sourceText: string;
  templateBody: string;
  variables: PromptTemplateVariable[];
}

export interface AutoFormatPromptDto {
  sourceText: string;
}

export type FobContainerType = '20GP' | '40GP' | '40HQ';

export type FobChargeCode =
  | 'trucking'
  | 'thc'
  | 'documentation'
  | 'customs'
  | 'vgm'
  | 'port_security'
  | 'seal'
  | 'other';

export type FobChargeBasis =
  | 'per_container'
  | 'per_shipment'
  | 'per_cbm'
  | 'per_weight'
  | 'per_piece';

export type FobChargeCurrency = 'CNY' | 'USD';

export type FobPriceType = 'exw' | 'tax_included';

export interface FobCharge {
  id: string;
  code: FobChargeCode;
  name: string;
  amount: number | null;
  currency: FobChargeCurrency;
  basis: FobChargeBasis;
  confidence: 'estimated' | 'confirmed';
  origin: 'ai' | 'manual';
  included: boolean;
  sourceTitle: string;
  sourceUrl: string;
  sourceDate: string;
  note: string;
}

export interface FobCitation {
  title: string;
  url: string;
  publishTime: string;
  siteName: string;
}

export interface SearchFobLocalCostDto {
  country: string;
  province: string;
  city: string;
  address: string;
  port: string;
  containerType: FobContainerType;
}

export interface FobLocalCostSearchResult {
  searchedAt: string;
  locationLabel: string;
  summary: string;
  gaps: string[];
  charges: FobCharge[];
  citations: FobCitation[];
}
