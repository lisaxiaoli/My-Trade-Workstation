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

export interface CreateChecklistDto {
  tagId: string;
  moduleName: string;
  fields: ChecklistFieldDto[];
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

// ========== 日程事件 ==========

export interface ScheduleEvent {
  id: string;
  title: string;
  description: string | null;
  startAt: string;
  endAt: string;
  location: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateScheduleEventDto {
  title: string;
  description?: string;
  startAt: string;
  endAt: string;
  location?: string;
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
