# 功能文档（func.md）

> 记录项目已实现的业务模块、接口与前端能力，便于复用与扩展。

---

## 供应商评估 Supplier Assessment

> 菜单入口为单一页面「供应商评估」，后续接入供应商管理与评估流程。

### 前端
| 层级 | 路径 | 说明 |
|------|------|------|
| 路由/菜单 | `/supplier-assessments`，菜单名「供应商评估」 | `App.tsx` / `MainLayout.tsx` |
| 页面 | `src/pages/SupplierAssessmentPage.tsx` | 占位页；旧路径 `/suppliers`、`/assessments` 会重定向至此 |

---

## 标签 Tag

### 数据模型
| 字段 | 类型 | 说明 |
|------|------|------|
| id | String (cuid) | 主键 |
| name | String | 标签名称 |
| type | String | 所属模块标识，自查清单固定 `checklist` |
| sort | Int | 排序 |
| createdAt | DateTime | 创建时间 |

### 默认种子数据（type = checklist）
1. 报价单自查  
2. 商务邮件自查  
3. PI自查  
4. PPT制作自查  

种子命令：`cd backend && pnpm prisma db seed`

### 接口
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/tags?type=checklist` | 按类型获取标签列表 |
| POST | `/api/tags` | 新建标签（body: name, type, sort?） |

### 后端文件
- `src/modules/tag/tag.module.ts`
- `src/modules/tag/tag.controller.ts`
- `src/modules/tag/tag.service.ts`
- `src/modules/tag/dto/create-tag.dto.ts`
- `src/modules/tag/dto/query-tag.dto.ts`

### 前端
- `src/services/tag.ts` → `tagApi.list` / `tagApi.create`

---

## 自查清单 Checklist

### 数据模型
| 字段 | 类型 | 说明 |
|------|------|------|
| id | String (cuid) | 主键 |
| tagId | String | 关联 Tag |
| moduleName | String | 模块名 |
| fieldName | String | 字段名 |
| checkPoints | Json (string[]) | 检查要点列表 |
| createdAt | DateTime | 创建时间 |

### 接口
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/checklists` | 列表，支持 `?tagId=` 筛选 |
| POST | `/api/checklists` | 创建清单（一个模块下可批量多个字段） |
| PUT | `/api/checklists/modules` | 编辑整个模块（可改标签/模块名/字段/要点） |
| DELETE | `/api/checklists/modules` | 删除整个模块（body: moduleName, tagId?） |
| DELETE | `/api/checklists/:id` | 删除单个字段 |
| DELETE | `/api/checklists/:id/check-points/:index` | 删除单条检查要点（删光则移除字段） |

#### POST body 校验
```json
{
  "tagId": "必填",
  "moduleName": "必填",
  "fields": [
    { "fieldName": "必填", "checkPoints": ["至少1条"] }
  ]
}
```

#### PUT body 校验（编辑模块）
```json
{
  "originalTagId": "必填，原标签 ID",
  "originalModuleName": "必填，原模块名",
  "tagId": "必填",
  "moduleName": "必填",
  "fields": [
    { "id": "已有字段必填", "fieldName": "必填", "checkPoints": ["至少1条"] },
    { "fieldName": "新字段无 id", "checkPoints": ["至少1条"] }
  ]
}
```

### 后端文件
- `src/modules/checklist/checklist.module.ts`
- `src/modules/checklist/checklist.controller.ts`
- `src/modules/checklist/checklist.service.ts`
- `src/modules/checklist/dto/create-checklist.dto.ts`
- `src/modules/checklist/dto/query-checklist.dto.ts`
- `src/modules/checklist/dto/delete-module.dto.ts`
- `src/modules/checklist/dto/update-checklist-module.dto.ts`

### 前端
| 层级 | 路径 | 说明 |
|------|------|------|
| 路由/菜单 | `/checklists`，菜单名「自查清单」 | `App.tsx` / `MainLayout.tsx` |
| 页面 | `src/pages/ChecklistPage.tsx` | Tabs + 新建/编辑弹窗 + 模块卡片（竖排/折叠） |
| 业务组件 | `src/components/business/ChecklistModuleCard.tsx` | 模块卡片：默认 8 条要点，可展开 |
| Hook | `src/hooks/use-checklist.ts` | 加载/创建/编辑/删除模块·字段·要点 |
| Service | `src/services/checklist.ts` | list / create / updateModule / remove / removeModule / removeCheckPoint |
| 类型 | `src/types/api.ts` | Tag / Checklist / CreateChecklistDto / UpdateChecklistModuleDto / DeleteModuleDto |

### 页面交互
1. 顶部 Tabs：全部 + 各 checklist 标签；右侧「新建清单模板」
2. 新建 Modal：标签、模块名；字段可动态增删，每个字段下可动态增删检查要点
3. 编辑 Modal：模块标题旁「编辑」，可修改标签、模块名、字段与检查要点（含新增/移除字段）
4. 列表：响应式卡片墙（1/2/3/4 列）；每模块一张单词卡样式，带阴影与悬浮抬起；字段竖排，默认 8 条要点可展开
5. 删除：卡片右上角删整个模块；字段旁删字段；要点旁删单条要点

---

## 日历任务 CalendarTask

> 独立模块，挂在「日程」页；与待办页数据隔离。

### 数据模型
| 字段 | 类型 | 说明 |
|------|------|------|
| id | String (cuid) | 主键 |
| title | String | 任务标题 |
| remark | String? | 备注 |
| taskDate | Date | 挂靠的日历日期 |
| dueAt | DateTime | 截止时间（含时分） |
| priority | String | `p0` / `p1` / `p2` / `p3`（越小越紧急） |
| status | String | `pending` / `done` |
| createdAt | DateTime | 创建时间 |
| updatedAt | DateTime | 更新时间 |

### 接口
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/calendar-tasks?start=&end=` | 按日期区间查任务（ISO 日期） |
| POST | `/api/calendar-tasks` | 创建任务 |
| PUT | `/api/calendar-tasks/:id` | 更新任务（含改状态） |
| DELETE | `/api/calendar-tasks/:id` | 删除任务 |

#### POST body
```json
{
  "title": "必填",
  "taskDate": "YYYY-MM-DD 或 ISO",
  "dueAt": "ISO 截止时间",
  "priority": "p0|p1|p2|p3",
  "remark": "可选"
}
```

### 后端文件
- `src/modules/calendar-task/calendar-task.module.ts`
- `src/modules/calendar-task/calendar-task.controller.ts`
- `src/modules/calendar-task/calendar-task.service.ts`
- `src/modules/calendar-task/dto/create-calendar-task.dto.ts`
- `src/modules/calendar-task/dto/update-calendar-task.dto.ts`
- `src/modules/calendar-task/dto/query-calendar-task.dto.ts`

### 前端
| 层级 | 路径 | 说明 |
|------|------|------|
| 路由/菜单 | `/calendar`，菜单名「日程」 | `App.tsx` / `MainLayout.tsx` |
| 页面 | `src/pages/CalendarPage.tsx` | 月历 + 当日面板 + 任务表单 |
| 业务组件 | `CalendarMonthView` / `CalendarDayPanel` / `CalendarTaskFormModal` | 月历格点、侧栏、新建编辑弹窗 |
| Hook | `src/hooks/use-calendar-task.ts` | 按月加载、选日、CRUD、勾选完成 |
| Service | `src/services/calendar-task.ts` | list / create / update / remove |
| 工具 | `src/lib/calendar-priority.ts` | 优先级文案与颜色 |
| 工具 | `src/lib/task-countdown.ts` | 截止倒计时文案与色档 |
| 类型 | `src/types/api.ts` | CalendarTask / CreateCalendarTaskDto / UpdateCalendarTaskDto |

### 页面交互
1. 月历视图展示当月任务（格子内最多 3 条，按 P0–P3 着色）
2. 月历下方同排：左侧优先级筛选（本月计数），右侧当日任务面板
3. 任务按 P0→P3 排序，同优先级按截止时间升序
4. 点击某一天 → 侧栏任务列表；优先级以彩色圆点展示（不显示中文级别名）
5. 「添加/编辑任务」：标题、截止时间、优先级彩色并列选项、备注；挂靠日随截止时间日期同步，保存后跳转到对应日期
6. 支持编辑、删除（确认弹窗）、勾选完成/取消完成
7. 今天日期格高亮显示
8. 当日面板待办：截止时间旁显示倒计时（>24h 为 `2d 3h` 灰色；≤24h 为时分秒；≤1h 橙色；≤10m 红色；截止后归 `00:00:00` 灰色；已完成不显示）

---

## 节日 Holiday

> 第一期：`date-holidays` 同步 + 按国查询公休 + 偏好保存；月历短名与悬停详情已接入。

### 数据模型
| 字段 | 类型 | 说明 |
|------|------|------|
| id | String (cuid) | 主键 |
| country | String | ISO 国家码，如 `CN` |
| date | Date | 节日日期 |
| name | String | 节日名称 |
| type | String | `public` / `bank` / `school` / `optional` / `observance` 等 |
| source | String | 数据来源，当前固定 `date-holidays` |
| createdAt / updatedAt | DateTime | 时间戳 |

唯一约束：`(country, date, name)`

### 偏好模型 HolidayPreference
| 字段 | 类型 | 说明 |
|------|------|------|
| id | String | 固定 `default` |
| countries | Json (string[]) | 收藏国家，最多 3 个 |
| activeCountry | String? | 当前查看国（须属于 countries） |
| updatedAt | DateTime | 更新时间 |

### 接口
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/holidays?countries=&start=&end=&mode=` | 按国家+日期区间查询；`mode` 默认 `workday` |
| POST | `/api/holidays/sync` | date-holidays 同步指定国某年 |
| GET | `/api/holidays/preferences` | 读取节日国家偏好 |
| PUT | `/api/holidays/preferences` | 保存偏好（最多 3 国）并同步各国当年节日 |

#### PUT preferences body
```json
{ "countries": ["CN", "JP", "US"], "activeCountry": "CN" }
```

### 环境变量
| 变量 | 说明 |
|------|------|
| `HOLIDAY_DEFAULT_COUNTRY` | 默认同步国家，默认 `CN` |

### 后端文件
- `src/modules/holiday/holiday.module.ts`
- `src/modules/holiday/holiday.controller.ts`
- `src/modules/holiday/holiday.service.ts`
- `src/modules/holiday/dto/holiday.dto.ts`
- `src/modules/holiday/dto/update-holiday-preference.dto.ts`

### 前端
| 层级 | 路径 | 说明 |
|------|------|------|
| 路由 | `/calendar/holidays` | 节日管理页；日程页入口「节日管理」 |
| 页面 | `src/pages/HolidayManagePage.tsx` | 搜索 + 分区标签过滤 + 勾选 + 底栏保存 |
| Hook | `src/hooks/use-holiday-manage.ts` | 偏好加载/保存、列表过滤、最多 3 国 |
| Hook | `src/hooks/use-calendar-holiday.ts` | 日程页节日拉取、查看国切换、按日标签 |
| 组件 | `src/components/business/HolidayHoverTip.tsx` | 节日悬停详情（全称、类型、国家） |
| 组件 | `src/components/business/CountryFlag.tsx` | ISO 码 → SVG 国旗（country-flag-icons） |
| Service | `src/services/holiday.ts` | list / sync / getPreference / savePreference |
| 目录 | `src/lib/holiday-countries.ts` | 静态国家分区与常用外贸标记 |
| 类型 | `src/types/api.ts` | Holiday / HolidayPreference 等 |

### 页面交互
1. 搜索国家名称或代码
2. 横向标签（常用外贸市场 / 亚洲全部 / 欧盟全部）只过滤下方列表
3. 「清空」清空已勾选国家
4. 卡片勾选，最多 3 国；保存写入后端偏好并在国家列表变化时同步当年节日；提示中展示各国同步条数
5. 「重新同步当年」：对已保存国家强制同步当前公历年（有未保存更改时需先保存）
6. 日程页未设置国家时展示引导条，一键跳转节日管理
7. 日程页：可在收藏国中切换「当前查看国」（下拉选项代码前显示 SVG 国旗）；月历格日期下显示该国公休短名（多节为「xx 等N项」）；悬停短名可看全称与类型
8. 当日面板顶部展示该日节日列表（只读，可悬停详情），任务列表在其下方
9. 翻月历到未缓存年份时，自动按国补拉该年节日后再展示
