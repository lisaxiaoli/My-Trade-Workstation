# 功能文档（func.md）

> 记录项目已实现的业务模块、接口与前端能力，便于复用与扩展。

---

## 提示词模板 Prompt Template

> 主路径：上传截图 → 豆包视觉（Responses API）抽文并自动模板化 → 轻量确认保存。  
> 兜底：粘贴原文 → AI 自动模板化 / 规则格式化；按分类标签筛选；使用时填参一键复制。

### 数据模型 PromptTemplate
| 字段 | 类型 | 说明 |
|------|------|------|
| id | String (cuid) | 主键 |
| title | String | 标题 |
| sourceText | LongText | 原始提示词（粘贴或 OCR 结果） |
| templateBody | LongText | 格式化后的模板（含 `{{key}}`） |
| variables | Json | `[{ key, label, sample? }]` |
| tagId | String | 分类标签（`Tag.type = prompt-template`） |
| createdAt / updatedAt | DateTime | 时间戳 |

### 默认种子标签（type = prompt-template，马卡龙色）
1. 询盘回复（天空蓝 `#A8D8EA`）  
2. 开发信（薄荷绿 `#B8E0D2`）  
3. 报价分析（蜜桃杏 `#FFCCB6`）  
4. 合规审查（香芋紫 `#D4C1EC`）  

分类走现有 Tag CRUD（`/api/tags`，`type=prompt-template`），前端支持新建/编辑/删除，颜色选自 10 色马卡龙色板。 

### 环境变量（豆包 / 火山方舟）
| 变量 | 说明 | 默认 |
|------|------|------|
| `ARK_API_KEY` | 火山方舟 API Key | 空（必填才能看图/AI 模板化） |
| `ARK_BASE_URL` | OpenAI 兼容 Base URL | `https://ark.cn-beijing.volces.com/api/v3` |
| `ARK_MODEL` | 视觉模型或接入点 ID | `doubao-seed-2-0-lite-260428` |

调用：`POST {ARK_BASE_URL}/responses`，`input_image`（data URL）+ `input_text`。

### 接口
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/prompt-templates?tagId=` | 列表，可按标签筛 |
| GET | `/api/prompt-templates/:id` | 详情 |
| POST | `/api/prompt-templates/extract-from-image` | multipart `file`：看图抽文并自动模板化 |
| POST | `/api/prompt-templates/auto-format` | body `{ sourceText }`：纯文本 AI 模板化 |
| POST | `/api/prompt-templates` | 创建 |
| PUT | `/api/prompt-templates/:id` | 更新 |
| DELETE | `/api/prompt-templates/:id` | 删除 |

#### 提取 / 自动模板化响应 data
```json
{
  "titleSuggestion": "询盘礼貌回复",
  "sourceText": "原文…",
  "templateBody": "……{{customer}}……",
  "variables": [{ "key": "customer", "label": "客户名", "sample": "Acme" }]
}
```

#### POST / PUT body
```json
{
  "title": "必填",
  "sourceText": "原始提示词",
  "templateBody": "含 {{customer}} 的模板",
  "variables": [{ "key": "customer", "label": "客户名", "sample": "Acme" }],
  "tagId": "prompt-template 类型标签 id"
}
```

- `variables[].key`：`/^[a-zA-Z_][a-zA-Z0-9_]*$/`，唯一  
- `templateBody` 中每个 `{{key}}` 必须在 variables 中声明，反之亦然  
- 标签删除：若仍被模板引用则拒绝  

### 自动识别规则（前端兜底）
优先级：已有 `{{key}}` → 身份角色（“你是一个/一名/一位…”、“请扮演…”、“角色设定：…”统一为 `{{role}}`，名称“身份角色”）→ `「」`/`『』`/`【】` → `"..."`/`'...'` → `[...]`（2–80 字，排除纯数字）

### 后端文件
- `src/modules/prompt-template/prompt-template.module.ts`
- `src/modules/prompt-template/prompt-template.controller.ts`
- `src/modules/prompt-template/prompt-template.service.ts`
- `src/modules/prompt-template/ark-prompt-extract.service.ts`
- `src/modules/prompt-template/dto/*`

### 前端
| 层级 | 路径 | 说明 |
|------|------|------|
| 路由/菜单 | `/prompt-templates`，菜单「提示词模板」 | `App.tsx` / `MainLayout.tsx` |
| 页面 | `src/pages/PromptTemplatePage.tsx` | Tabs + 卡片墙 + 新建/编辑/使用 |
| 业务组件 | `PromptTemplateCard` / `PromptTemplateFormModal` / `PromptTemplateUseModal` | 列表卡、看图提取、填参复制 |
| Hook | `src/hooks/use-prompt-template.ts` | 加载 / CRUD / 分类创建 |
| Service | `src/services/prompt-template.ts` | CRUD + extractFromImage + autoFormat |
| 工具 | `src/lib/format-prompt-template.ts` | 规则识别、标变量、填参渲染 |
| 类型 | `src/types/api.ts` | PromptTemplate* / ExtractedPromptTemplate |

### 页面交互
1. 顶部说明 +「从图片新建 / 粘贴新建」
2. 分类筛选区独立卡片：Tabs 彩色圆点；右侧「新建分类 / 分类管理」与筛选条留白分隔；选中某分类时可「编辑当前分类」
3. 「分类管理」弹窗列出全部分类，逐条编辑名称/马卡龙色或删除
4. 新建：上传截图 → 豆包自动填表 → 选分类保存；也可粘贴后 AI/规则模板化
5. 使用：模板中的 `{{key}}` 显示为中文变量胶囊，点击聚焦对应输入框；变量默认留空、示例仅作 placeholder，可一键填入示例/清空；点击「套用变量」生成可继续编辑的最终提示词，变量变更后提示重新套用，复制时提示未填变量；卡片展示分类色点与马卡龙标签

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
| type | String | 所属模块标识：`checklist` / `notebook` / `prompt-template` |
| color | String | 索引贴颜色（马卡龙 hex，默认 `#F8C8DC`） |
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
| GET | `/api/tags?type=` | 按类型获取标签列表 |
| POST | `/api/tags` | 新建标签（body: name, type, color?, sort?） |
| PUT | `/api/tags/:id` | 更新名称/颜色/排序（body: name?, color?, sort?） |
| DELETE | `/api/tags/:id` | 删除；若仍被自查清单或提示词模板引用则拒绝；笔记关联级联解除 |

笔记本标签 `color` 须为 10 种马卡龙色之一；分类 `color` 须为 10 种莫兰迪色之一（见 `morandi-tag-colors`）。  
每篇笔记最多挂 **4** 个标签。

### 后端文件
- `src/modules/tag/tag.module.ts`
- `src/modules/tag/tag.controller.ts`
- `src/modules/tag/tag.service.ts`
- `src/modules/tag/dto/create-tag.dto.ts`
- `src/modules/tag/dto/update-tag.dto.ts`
- `src/modules/tag/dto/query-tag.dto.ts`
- `src/common/constants/morandi-tag-colors.ts`

### 前端
- `src/services/tag.ts` → `tagApi.list` / `create` / `update` / `remove`
- `src/lib/morandi-tag-colors.ts` → 10 色色板
- `NotebookTagFormModal` → 新建/编辑标签时选色
- `NotebookTagSticker` → 列表左侧索引贴图标

---

## 自查清单 Checklist

### 数据模型
| 字段 | 类型 | 说明 |
|------|------|------|
| id | String (cuid) | 主键 |
| tagId | String | 关联 Tag |
| moduleName | String | 模块名 |
| fieldName | String | 字段名 |
| checkPoints | Json | 检查要点列表：`{ text: string; important: boolean }[]`（兼容旧版纯字符串，视为非重要） |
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
| PATCH | `/api/checklists/:id/check-points/:index/important` | 切换要点重要标记（每字段最多 2 条） |

#### POST body 校验
```json
{
  "tagId": "必填",
  "moduleName": "必填",
  "fields": [
    {
      "fieldName": "必填",
      "checkPoints": [
        { "text": "至少1条", "important": false },
        { "text": "可选重要", "important": true }
      ]
    }
  ]
}
```

- 每个字段 `checkPoints` 至少 1 条
- 每个字段 `important: true` 最多 **2** 条

#### PUT body 校验（编辑模块）
```json
{
  "originalTagId": "必填，原标签 ID",
  "originalModuleName": "必填，原模块名",
  "tagId": "必填",
  "moduleName": "必填",
  "fields": [
    {
      "id": "已有字段必填",
      "fieldName": "必填",
      "checkPoints": [{ "text": "至少1条", "important": false }]
    },
    {
      "fieldName": "新字段无 id",
      "checkPoints": [{ "text": "至少1条", "important": true }]
    }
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
| 业务组件 | `src/components/business/ChecklistModuleCard.tsx` | 模块卡片：默认 8 条要点，可展开；重要要点金星+浅色高亮 |
| 业务组件 | `src/components/business/ChecklistFieldsEditor.tsx` | 新建/编辑表单中的字段与要点编辑（星标切换重要） |
| Hook | `src/hooks/use-checklist.ts` | 加载/创建/编辑/删除模块·字段·要点 |
| Service | `src/services/checklist.ts` | list / create / updateModule / remove / removeModule / removeCheckPoint |
| 类型 | `src/types/api.ts` | Tag / Checklist / ChecklistCheckPoint / CreateChecklistDto / UpdateChecklistModuleDto |

### 页面交互
1. 顶部 Tabs：全部 + 各 checklist 标签；右侧「新建清单模板」
2. 新建 Modal：标签、模块名；字段可动态增删，每个字段下可动态增删检查要点
3. 编辑 Modal：模块标题旁「编辑」，可修改标签、模块名、字段与检查要点（含新增/移除字段）；重要标记在卡片上操作，编辑时会保留已有重要状态
4. 列表：响应式卡片墙（1/2/3/4 列）；普通要点灰点；重要要点金色星 + 与标签同色浅底高亮
5. 删除：卡片右上角删整个模块；字段旁删字段；要点旁删单条要点
6. 重要标记：要点左侧标记可点击——重要时金色实心星（再点取消）；普通时灰点，悬停变为空心星可标记（每字段最多 2 条）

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
| 页面 | `src/pages/CalendarPage.tsx` | 三栏：优先级筛选 + 月历 + 当日面板 |
| 业务组件 | `CalendarMonthView` / `CalendarDayPanel` / `CalendarTaskFormModal` | 月历格点、侧栏、新建编辑弹窗 |
| Hook | `src/hooks/use-calendar-task.ts` | 按月加载、选日、CRUD、勾选完成 |
| Service | `src/services/calendar-task.ts` | list / create / update / remove |
| 工具 | `src/lib/calendar-priority.ts` | 优先级文案与颜色 |
| 工具 | `src/lib/task-countdown.ts` | 截止倒计时文案与色档 |
| 类型 | `src/types/api.ts` | CalendarTask / CreateCalendarTaskDto / UpdateCalendarTaskDto |

### 页面交互
1. 月历视图展示当月任务（格子内默认最多露出 4 条，超出可滚轮查看，滚动条仅悬停时显示，按 P0–P3 着色）
2. 三栏布局：左侧优先级筛选（本月计数，可收纳为图标轨），中间月历，右侧当日任务面板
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

---

## 笔记本 Notebook

> 富文本笔记（Tiptap JSON）+ 单归属文件夹 + 跨夹多标签 + 图片 URL。

### 数据模型

#### Notebook
| 字段 | 类型 | 说明 |
|------|------|------|
| id | String (cuid) | 主键 |
| title | String | 标题 |
| content | Json | Tiptap 文档 JSON（图片节点只存 URL） |
| plainText | Text | 从 content 抽取的纯文本，列表预览与搜索 |
| isPinned | Boolean | 是否置顶，默认 false |
| folderId | String? | 所属文件夹；`null` = 未分类；删除文件夹时 SetNull |
| createdAt / updatedAt | DateTime | 时间戳 |

索引：`(isPinned, updatedAt)`、`updatedAt`、`folderId`

#### NotebookFolder（期次 A：扁平；parentId 预留）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | String (cuid) | 主键 |
| name | String | 文件夹名称 |
| color | String | 莫兰迪色（默认 `#A8B5A2`），用于导航实心文件夹图标与图谱节点着色 |
| parentId | String? | 父夹；期次 A 创建时固定 null |
| sort | Int | 排序 |
| createdAt / updatedAt | DateTime | 时间戳 |

删除规则：有子夹或仍有笔记时禁止删除。

#### NotebookTag（多对多中间表）
| 字段 | 类型 | 说明 |
|------|------|------|
| notebookId | String | 关联 Notebook，级联删除 |
| tagId | String | 关联 Tag（`type=notebook`），级联删除 |

主键：`(notebookId, tagId)`

#### NotebookLink（双向链接边表）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | String (cuid) | 主键 |
| fromId | String | 源笔记（正文含 notebookLink） |
| toId | String | 目标笔记 |
| createdAt | DateTime | 创建时间 |

- 唯一：`(fromId, toId)`；索引：`toId`
- 源/目标笔记删除时级联删边
- **保存正文时重建**出站边（跳过自链与不存在的 id）

#### Tag 扩展
- `type` 取值新增 `notebook`（与 `checklist` 隔离）
- Tag 增加 `notebookTags` 关联

### 文件夹接口
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/notebook-folders` | 列表（含 `notebookCount`、`color`） |
| POST | `/api/notebook-folders` | 创建（body: name, color?, sort?） |
| PUT | `/api/notebook-folders/:id` | 重命名 / 改颜色 / 改排序 |
| DELETE | `/api/notebook-folders/:id` | 空夹才可删 |

`color` 须为 10 种莫兰迪色之一（与标签马卡龙色板分离）。

### 笔记接口
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/notebooks` | 分页列表（不含 content；plainText 截断约 200 字） |
| GET | `/api/notebooks/:id` | 详情（含完整 content + tags + folder） |
| GET | `/api/notebooks/:id/headings` | 返回该笔记可链接的标题目录（含稳定锚点 id） |
| GET | `/api/notebooks/:id/backlinks` | 反向链接列表（链到本文的笔记） |
| GET | `/api/notebooks/graph` | 双向链接图谱（nodes + edges） |
| POST | `/api/notebooks/ensure-by-title` | 按标题查找或创建笔记（一键建链） |
| POST | `/api/notebooks/ai-structure` | 豆包智能排版：纯文本 → Markdown（body: `{ text }`，最长约 5 万字） |
| POST | `/api/notebooks` | 创建 |
| PUT | `/api/notebooks/:id` | 更新（可改标题/正文/标签/文件夹/置顶；正文变更时重建链接边） |
| DELETE | `/api/notebooks/:id` | 删除 |

#### 图谱响应 data
```json
{
  "nodes": [{
    "id": "...",
    "title": "...",
    "isPinned": false,
    "folderId": null,
    "folderName": null,
    "folderColor": null,
    "snippet": "正文前约 120 字纯文本"
  }],
  "edges": [{ "fromId": "...", "toId": "..." }]
}
```

图谱前端：节点半径按**入度**（被引用次数）缩放；按分类色填充（未分类固定灰）；滚轮缩放、空白拖动画布、拖节点固定位置；悬停显示标题+摘要。

#### ensure-by-title body
- `title`（必填）、`folderId?`（可空）
- 若已存在同标题笔记则直接返回；否则创建空正文笔记

正文 `notebookLink` 节点 attrs：`notebookId` / `title` / `headingId?` / `headingTitle?` / `broken` / `brokenHeading?` / `pending`。  
- 打开详情时按存活笔记校正标题；目标不存在则 `broken=true`  
- 若链接到标题，则按 `headingId` 校正 `headingTitle`；目标标题不存在则 `brokenHeading=true`
- `pending=true` 或无 `notebookId`：未创建链接；打开时若标题已存在则自动绑定  
- 目标笔记改名时，同步更新所有引用方正文中的 `title`

#### 反向链接响应 data
```json
{
  "items": [
    {
      "id": "源笔记id",
      "title": "标题",
      "snippet": "上下文纯文本（约 120 字，含高亮段）",
      "snippetParts": [
        { "text": "前文…", "highlight": false },
        { "text": "当前笔记标题", "highlight": true },
        { "text": "…后文", "highlight": false }
      ],
      "updatedAt": "ISO8601"
    }
  ]
}
```

#### 列表 Query
| 参数 | 说明 |
|------|------|
| page / pageSize | 默认 1 / 20，pageSize 最大 100 |
| keyword | 匹配 title 或 plainText |
| tagId | 包含该标签的笔记 |
| folderId | 省略=全部；`uncategorized`=未分类；具体 id=该夹；可与 tagId AND |
| sortBy | `updatedAt`（默认）/ `createdAt` / `title` |
| sortOrder | `desc`（默认）/ `asc`；始终先按 `isPinned` 降序 |

#### POST / PUT body 增量
- `folderId`: string \| null（null / 省略创建时 = 未分类；PUT 传 null 移出文件夹）
- 其余字段同前（title / content / tagIds / isPinned / expectedUpdatedAt）
- 正文中的双向链接节点：`{ type: "notebookLink", attrs: { notebookId, title, pending?, broken? } }`
- 正文中的高亮块节点：`{ type: "callout", attrs: { variant, title?, collapsed? }, content: [...] }`（禁止嵌套 callout / 表格）

### 图片上传 Upload

> 正文不存 Base64；先上传拿 URL，再写入 Tiptap Image 节点。  
> 前端上传前会压缩：最长边 2048、优先 WebP（否则 JPEG）质量 0.82；GIF 不重编码。压缩后仍超限则提示失败。

#### 环境变量
| 变量 | 说明 | 默认 |
|------|------|------|
| `UPLOAD_DIR` | 本地上传根目录（相对 backend 或绝对路径） | `uploads` |
| `UPLOAD_MAX_SIZE` | 后端单文件字节上限 | `5242880`（5MB） |
| `UPLOAD_BASE_URL` | 返回 URL 前缀（无尾斜杠） | `/uploads/notebooks` |
| `VITE_UPLOAD_MAX_SIZE` | 前端压缩后校验上限，须与后端一致 | `5242880`（5MB） |

#### 接口
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/uploads` | `multipart/form-data`，字段名 `file` |

#### 响应 data
```json
{
  "url": "/uploads/notebooks/{uuid}.webp",
  "filename": "{uuid}.webp",
  "originalName": "photo.webp",
  "size": 12345,
  "mimeType": "image/webp"
}
```

#### 约束
- 仅允许：`image/jpeg`、`image/png`、`image/webp`、`image/gif`
- 前端：`src/lib/compress-image.ts`（插图/粘贴/拖拽共用）
- 文件写入 `{UPLOAD_DIR}/notebooks/`，以 UUID 重命名
- 静态访问前缀 `/uploads`（不在 `/api` 下）；开发环境 Vite 代理 `/uploads`

#### 后端文件
- `src/modules/upload/upload.module.ts`
- `src/modules/upload/upload.controller.ts`
- `src/modules/upload/upload.service.ts`
- `src/modules/upload/upload.types.ts`
- `main.ts`：`useStaticAssets` 挂载上传目录

### 笔记本后端文件
- `src/modules/notebook/`（CRUD + 反向链接 + 图谱 + ensure-by-title + 智能排版）
- `src/modules/notebook/notebook-ai.service.ts`（豆包 Responses：纯文本 → Markdown）
- `src/modules/notebook/notebook-link.util.ts`（保存时重建边 / 改名同步标题 / 打开时解析死链与 pending）
- `src/modules/notebook/notebook-backlink.util.ts`（反链上下文高亮片段）
- `src/modules/notebook/notebook-mapper.util.ts`（详情映射与链接校正）
- `src/modules/notebook/notebook-graph.util.ts`（图谱数据）
- `src/modules/notebook/notebook-validate.util.ts`（标签/分类校验）
- `src/modules/notebook-folder/`（文件夹 CRUD）
- `src/common/utils/tiptap-plain-text.ts`
- `src/common/utils/tiptap-notebook-links.ts`
- `src/common/utils/ark-responses.ts`（火山方舟 Responses 共用调用）

### 前端
| 层级 | 路径 | 说明 |
|------|------|------|
| 路由/菜单 | `/notebooks`、`/notebooks/graph`，菜单名「笔记本」 | `App.tsx` / `MainLayout.tsx` |
| 页面 | `NotebookPage` / `NotebookGraphPage` | 编辑页；力导向图谱页 |
| 业务组件 | `Notebook*` / `NotebookBacklinks` / `NotebookLinkSuggestionList` / `NotebookGraphCanvas` / `NotebookFolderFormModal` / `NotebookExcelImportModal` | 双向链接 + 图谱 + 分类选色 + Excel 导入 |
| Hook | `use-notebook.ts` / `use-notebook-list.ts` / `use-notebook-backlinks.ts` / `use-notebook-editor-prefs.ts` | 含全局正文字号 localStorage |
| Service | `notebook.ts`（含 `getGraph` / `ensureByTitle` / `aiStructure`）等 | |
| 工具 | `notebook-link-extension.ts` / `notebook-excel.ts` / `notebook-markdown.ts` / `notebook-plain-structure.ts` / `notebook-clipboard.ts` / `notebook-callout-extension.ts` / `notebook-callout-markdown.ts` / `notebook-font-size-extension.ts` / `notebook-editor-font-size.ts` / `notebook-list-item-extension.ts` / `notebook-heading.ts` / `notebook-heading-fold-extension.ts` / `notebook-heading-copy-link-extension.ts` | 含列表项可嵌标题；待办 TaskList/TaskItem；标题稳定锚点；标题级深链接跳转；悬停复制标题链接；复制时下划线 → `<u>`；豆包等扁平 HTML 粘贴按纯文本恢复换行与序号列表 |
| 类型 | `src/types/api.ts` | Notebook* / Graph* / Ensure* / NotebookAiStructureResult |

### 页面交互
1. 左栏分类：全部 / 未分类 / 自定义分类（新建、编辑可配莫兰迪色、删除）；点击筛选；**实心文件夹图标**按分类色显示；分类区可收起并记忆状态
2. 左栏标签：全部标签 / 自定义标签（新建、编辑、删除）；点击筛选；可与分类叠加；标签区可收起并记忆状态，避免标签过多挤压笔记列表
3. 右栏：所属分类（单选可清空）+ 多标签 + 置顶 + Tiptap
4. 在某分类下「新建」时，新笔记默认归属当前分类（全部/未分类则不归属）
5. 自动保存：停止编辑 2s 防抖；连续编辑满 30s 强制保存；切标签页立即保存；关闭页用 fetch keepalive（PUT）；无变更跳过请求；右上角显示 saving... / 已保存 HH:mm
6. Tiptap：粗体/斜体/**下划线**/删除线/行内代码、字体颜色、高亮、**字号**（选区 12–24px / 默认清除；**全局正文字号** 12–20px 存 localStorage）、H1–H9、**点击折叠多级标题**（仅折叠自身及子孙，兄弟互不影响）、**引用 blockquote**（工具栏切换；粘贴 `>` Markdown 自动转换）、**待办框列表**（工具栏切换；勾选划掉；支持嵌套；输入 `- [ ]` / 粘贴 GFM 待办；复制为 `- [ ]`/`- [x]`）、**有序列表内标题回车**（同级 H2 等拆成新列表项，后续序号自动 +1）、粘贴/拖拽压缩上传图片；**粘贴 Markdown**（`#`/`##`/列表/引用/代码块等）自动转为对应标题与段落结构（H7–H9 支持）；**粘贴高亮块 Markdown**（`:::info`…`:::` 或 `> [!WARNING]` 等 GitHub Alerts）；**复制**选区时高亮块序列化为 `:::` 围栏（下划线序列化为 `<u>`）；**粘贴结构化纯文本**（「一、」「第X章」、短标题+长段等）启发式升为标题/列表；**粘贴豆包等扁平 HTML**（缺 `p`/`br`、换行仅在文本节点或纯文本里）自动恢复段落与 `1.`/`1、` 有序列表；工具栏**智能排版**（豆包，有选区排选区否则排全文，依赖 `ARK_*`，可对强调段输出 `:::variant`）；**高亮块 Callout**（5 种固定类型；块头可编辑标题、折叠/展开、左侧把手拖拽排序；工具栏亦可改标题/折叠；首段空行 Backspace 退出）；**表格**（插入空表可自定义行列；单元格右键可插入自定义行数/列数并删除；工具栏田字图标下拉选无框线/所有框线/外侧/粗匣/全表及单边框线；导入 Excel 静态值；横向滚动；Excel 上限 200×40）
7. 双向链接（期次 A）：输入 `[[` 或工具栏「笔记链接」搜索已有笔记插入；正文只显示笔记名（不显示 `[[`）；点击跳转；底部展示反向链接；保存时同步边表
8. 双向链接（期次 B）：死链灰显删除线；改名同步引用标题；反链上下文高亮当前标题
9. 双向链接（期次 C）：`[[新标题]]` 可选「创建」插入 pending 链接，点击一键建笔记；左上角「图谱」进入力导向视图
10. 双向链接（期次 D）：支持“笔记 / 标题”深链接；选择某笔记后可继续选择其标题；点击时自动展开折叠并滚动到目标标题；若标题已不存在则仍打开原笔记并提示；**悬停标题可复制标题链接**（剪贴板为 `[[笔记#标题]]` 与链接节点；Ctrl+C 仍复制标题内容）
11. 左栏笔记区可独立收起并记忆状态；列表分页每页 20 条，底部「加载更多」追加；筛选/搜索时重置为第 1 页
12. 标签索引贴：新建/编辑可选 10 种**马卡龙色**；列表左侧显示彩色索引贴；每篇最多 4 个标签
13. 图谱视觉：入度定节点大小；按**莫兰迪分类色**着色（未分类灰）；滚轮缩放 / 空白平移 / 拖节点固定；悬停标题+摘要；顶部分类图例

### 实现进度
1. ✅ Prisma 模型（`notebooks` / `notebook_tags`）
2. ✅ Upload 模块（本地盘插图）
3. ✅ Notebook CRUD 接口
4. ✅ 前端左右栏 + Tiptap
5. ✅ 期次 A：扁平分类（folder）+ `folderId` + 左栏筛选
6. ✅ 分类编辑 + 标签增删改查
7. ✅ 双向链接期次 A（`notebook_links` + `[[` 插入 + 反向链接列表）
8. ✅ 双向链接期次 B（死链样式 / 改名同步标题 / 反链上下文高亮）
9. ✅ 双向链接期次 C（pending 一键建笔记 + 图谱视图）
10. ✅ 左栏列表「加载更多」分页
11. ✅ 标签马卡龙色索引贴 + 每笔记最多 4 标签
12. ✅ 分类莫兰迪色（实心文件夹图标）+ 图谱入度/着色/缩放平移/悬停摘要
13. ✅ 笔记内表格 + Excel 导入（静态值，轻量方案）
14. ✅ 粘贴结构化：Markdown（一期）+ 纯文本启发式（二期）+ 豆包扁平 HTML 换行/序号恢复
15. ✅ 工具栏「智能排版」豆包兜底（`POST /notebooks/ai-structure`）
16. ✅ 高亮块 Callout（5 类型 + 工具栏 + Backspace 退出）
17. ✅ 高亮块二期：`:::variant` / GitHub `[!NOTE]` 粘贴 → Callout；复制 → `:::` 围栏；智能排版可输出高亮块
18. ✅ 高亮块三期：自定义标题 + 折叠/展开 + 左侧拖拽把手；Markdown 支持 `:::warning 标题` / `:::warning collapsed`
19. ✅ 字号：选区字号 mark + 全局正文字号（localStorage `notebook-editor-prefs`）
20. ✅ 引用 blockquote（工具栏 + 左竖线样式；Markdown `>` 粘贴）
21. ✅ 下划线（工具栏切换；复制序列化为 `<u>`）
22. ✅ 待办框列表（TaskList；工具栏 / `- [ ]` 输入 / GFM 粘贴；勾选划掉；可嵌套）
23. ✅ 标题级深链接（笔记内标题稳定锚点 + 标题选择器 + 点击自动展开并滚动定位）
24. ✅ 复制标题链接（悬停标题复制引用；粘贴为可跳转链接；Ctrl+C 仍复制标题内容）
25. ✅ 有序列表内同级标题回车：拆成新列表项，后续序号自动 +1

---

## 表格小助手 Table Assistant

> 报价单、规格表常用小工具。同一页用 Tabs：「常用单位换算」纯前端；「FOB（USD）计算器」本地即时计算，只有费用搜索走后端。

### 前端
| 层级 | 路径 | 说明 |
|------|------|------|
| 路由/菜单 | `/table-assistant`，菜单名「表格小助手」 | `App.tsx` / `MainLayout.tsx` |
| 页面 | `src/pages/TableAssistantPage.tsx` | Tabs：FOB 计算器、常用单位换算 |
| 业务组件 | `UnitConvertCard` | 双向输入、复制数值/整句、清空 |
| 业务组件 | `FobCalculatorPanel` / `FobRouteForm` / `FobSkuTable` / `FobChargePanel` / `FobResultPanel` | 路线、SKU、费用、结果 |
| Hook | `src/hooks/use-unit-pair.ts` | 一侧输入、另一侧即时换算 |
| Hook | `src/hooks/use-fob-calculator.ts` | 草稿、重算、搜索、导入 |
| 工具 | `src/lib/unit-convert.ts` | 换算系数、解析与展示格式 |
| 工具 | `src/lib/fob-calc.ts`、`fob-calc-math.ts`、`fob-draft.ts`、`fob-excel.ts` | 计算、本地草稿、Excel 导入导出 |
| Service | `src/services/fob-calculator.ts` | `POST /fob-local-costs/search` |
| 类型 | `src/types/api.ts` | `FobCharge` / `FobLocalCostSearchResult` |

### FOB（USD）计算器
推荐操作：填工厂城市、地址、起运港 → 选柜型并填汇率、柜容 → 手填或导入 SKU →「AI搜索FOB Local费用」→ 核对或修改费用 → 自动得到总 CBM、柜数、FOB Local/PCS、FOB Price → 导出报价表。

计算要点：
- 单箱 CBM = 长 × 宽 × 高 / 1,000,000；尺寸不全时才用供应商单箱 CBM
- 箱数向上取整；每件费用用实装件数（箱数 × 每箱装量）
- 工厂 USD = 人民币单价 / 汇率。价格类型（EXW / 含税出厂价）只作标注，不自动加税或扣税
- 每件费用直接加到每件；其余费用按各 SKU 体积占比分摊
- 单箱毛重才参与按千克计费和超重检查，净重不代替毛重
- 20GP / 40GP / 40HQ 默认参考柜容 28 / 58 / 68 CBM，限重可改
- 草稿存在浏览器 `localStorage`（`table-assistant-fob-draft-v1`）

AI 搜索：
- 只收起运地本地费用（拖车、THC、文件、报关、VGM、港杂、封条），不含海运费
- 没有网页来源，或金额对不上来源时，不填该费用
- 结果一律标为估算，用户可改金额、计费方式、是否计入，或改成已确认
- 环境变量：`ARK_SEARCH_MODEL`（空则用 `ARK_MODEL`）、`ARK_WEB_SEARCH_SOURCE`（`plugin` 或 `doubao`）
- 需在方舟开通联网内容插件或豆包搜索，且模型支持 `web_search`

### 接口
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/fob-local-costs/search` | body：`country`、`province`、`city`、`address`、`port`、`containerType`（20GP/40GP/40HQ） |

### 后端文件
- `src/modules/fob-calculator/`（controller / service / parser / util / dto）
- 联网调用复用 `src/common/utils/ark-responses.ts`

### 常用单位换算
| 类别 | 单位 | 系数（精确值） |
|------|------|----------------|
| 长度 | cm ↔ inch | 1 inch = 2.54 cm |
| 重量 | kg ↔ lb | 1 lb = 0.45359237 kg |
| 面积 | m² ↔ ft² | 1 ft² = 0.09290304 m² |

### 单位换算交互
1. 左右两侧均可输入，另一侧即时换算；支持粘贴带千分位逗号的数字
2. 每侧「复制」复制当前数值；点击下方整句（如 `100 cm = 39.3701 inch`）复制完整换算结果
3. 「清空」重置该换算卡片

### 实现进度
1. ✅ 菜单与页面骨架（Tabs，便于后续加功能）
2. ✅ 常用单位换算：cm/inch、kg/lb、m²/ft²
3. ✅ FOB（USD）计算器：SKU 导入、联网费用搜索、体积分摊、报价导出

---

## 外贸资讯 Trade News

> 一期 MVP：官方 RSS（主）+ 可选 GNews → 每日 10:00（Asia/Shanghai）拉取 → URL 去重 → 规则筛选打标 → 列表筛选。  
> 已扩展：包材/海关/检测分类；国内相关源 China Briefing、WTO、中国贸易救济信息网（HTML）。  
> 设计文档：`doc/外贸咨询设计.md` / `doc/新增渠道.md`

### 数据模型

#### TradeNews（`trade_news`）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | String (cuid) | 主键 |
| source | String | `us-commerce-news` / `us-ita-tradeology` / `eu-trade-news` / `cn-china-briefing` / `wto-news` / `cn-cacs` / `gnews` |
| title | String | 标题，最长 500 |
| summary | Text? | 摘要（截断约 2000 字，去 HTML） |
| url | Text | 原文链接（规范化后） |
| urlHash | String | 规范化 URL 的 SHA256，唯一 |
| topic | String | `packaging` / `customs` / `inspection` / `tariff` / `sanction` / `trade-remedy` / `logistics` / `policy` / `other` |
| publishedAt | DateTime? | 源发布时间 |
| fetchedAt | DateTime | 入库时间 |
| createdAt / updatedAt | DateTime | 时间戳 |

#### TradeNewsSyncLog（`trade_news_sync_logs`）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | String | 主键 |
| trigger | String | `cron` / `manual` |
| startedAt / finishedAt | DateTime | 起止 |
| status | String | `running` / `success` / `partial` / `failed` |
| summary | Json | 各源 `{ fetched, inserted, skipped, filtered, error? }` |

### 接口
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/trade-news` | 分页列表（topic/source/keyword/start/end） |
| GET | `/api/trade-news/meta` | 主题与来源筛选项 |
| GET | `/api/trade-news/sync/latest` | 最近一次同步日志 |
| GET | `/api/trade-news/:id` | 单条详情 |
| POST | `/api/trade-news/sync` | 手动同步（可选 body.sources） |

### 环境变量
| 变量 | 说明 | 默认 |
|------|------|------|
| `TRADE_NEWS_CRON_ENABLED` | 是否启用定时 | `true` |
| `TRADE_NEWS_CRON` | Cron 表达式 | `0 10 * * *` |
| `TRADE_NEWS_TZ` | 时区 | `Asia/Shanghai` |
| `TRADE_NEWS_GNEWS_ENABLED` | 是否拉 GNews | `false` |
| `GNEWS_API_KEY` | GNews Key | 空 |
| `TRADE_NEWS_GNEWS_QUERY` | 搜索词 | tariff/sanctions 等 |
| `TRADE_NEWS_RSS_US_COMMERCE` | 美国商务部 RSS | 默认空（常 403，跳过） |
| `TRADE_NEWS_RSS_US_ITA` | 美国贸易 RSS | `https://www.trade.gov/rss.xml` |
| `TRADE_NEWS_RSS_EU_TRADE` | 欧盟贸易 News RSS | newsroom trade feed |
| `TRADE_NEWS_RSS_CN_CHINA_BRIEFING` | China Briefing RSS | china-briefing.com/feed |
| `TRADE_NEWS_RSS_WTO` | WTO 新闻 RSS | wto.org latest_news_e.xml |
| `TRADE_NEWS_HTML_CN_CACS` | 中国贸易救济信息网列表页 | cacs 出口应诉公告页 |
| `TRADE_NEWS_TITLE_SIMILARITY_THRESHOLD` | 标题相似度阈值（0~1） | `0.92` |
| `TRADE_NEWS_TITLE_DEDUP_DAYS` | 标题去重回溯天数（按 fetchedAt） | `30` |

### 后端文件
- `src/modules/trade-news/`（controller / service / sync.service / scheduler / types / dto）
- `sources/rss.source.ts`、`sources/gnews.source.ts`、`sources/html-list.source.ts`
- `util/url-normalize.ts`、`util/topic-rules.ts`、`util/title-similarity.ts`

### 前端
| 层级 | 路径 | 说明 |
|------|------|------|
| 路由/菜单 | `/trade-news`，菜单「外贸资讯」；旧 `/news` 重定向 | `App.tsx` / `MainLayout.tsx` |
| 页面 | `TradeNewsPage.tsx` | 筛选 + 列表 + 立即同步 |
| Hook | `use-trade-news.ts` | 加载 / 筛选 / 同步 |
| Service | `services/trade-news.ts` | list / meta / sync / getLatestSync |
| 类型 | `types/api.ts` | TradeNews* |

### 页面交互
1. 主题 / 来源 Select + 时间筛选（全部 / 近7天 / 近30天 / 近90天 / 自定义 RangePicker）+ 关键词搜索；时间按 `publishedAt`，结束日含当天
2. 列表展示标题（外链）、主题/来源标签、摘要两行、发布时间
3. 「立即同步」写入 SyncLog 并 Toast 新增条数；单源失败为 partial
4. 空列表：无筛选时引导手动同步；有时间筛选时提示「该时间范围内暂无资讯」

### 去重策略
1. URL 规范化后 SHA256 唯一约束
2. 标题：近 N 天稿 + 本批已插入，做规范化完全匹配或 Dice（bigram）相似度 ≥ 阈值则跳过（计入 skipped）
3. 仅影响新入库；历史已重复条目不自动清理

### 实现进度
1. ✅ Prisma `trade_news` / `trade_news_sync_logs`
2. ✅ RSS + 可选 GNews 拉取与 URL 去重
3. ✅ 规则筛选 + 单主题打标
4. ✅ 列表 / meta / sync 接口 + 每日 10:00 Cron
5. ✅ 前端页面与菜单
6. ✅ 标题相似度去重（新入库）
7. ✅ 分类扩展 packaging / customs / inspection
8. ✅ 国内相关源：China Briefing、WTO、中国贸易救济信息网（HTML）
