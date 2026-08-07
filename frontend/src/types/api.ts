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
  sort: number;
  createdAt: string;
}

export interface CreateTagDto {
  name: string;
  type: string;
  sort?: number;
}

// ========== 检查清单 ==========

export interface Checklist {
  id: string;
  tagId: string;
  moduleName: string;
  fieldName: string;
  checkPoints: string[];
  createdAt: string;
  tag: Tag;
}

export interface ChecklistFieldDto {
  fieldName: string;
  checkPoints: string[];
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

// ========== 资讯 ==========

export interface News {
  id: string;
  title: string;
  summary: string | null;
  content: string | null;
  source: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateNewsDto {
  title: string;
  summary?: string;
  content?: string;
  source?: string;
  publishedAt?: string;
}
