# 功能文档（func.md）

> 记录项目已实现的业务模块、接口与前端能力，便于复用与扩展。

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

### 后端文件
- `src/modules/checklist/checklist.module.ts`
- `src/modules/checklist/checklist.controller.ts`
- `src/modules/checklist/checklist.service.ts`
- `src/modules/checklist/dto/create-checklist.dto.ts`
- `src/modules/checklist/dto/query-checklist.dto.ts`
- `src/modules/checklist/dto/delete-module.dto.ts`

### 前端
| 层级 | 路径 | 说明 |
|------|------|------|
| 路由/菜单 | `/checklists`，菜单名「自查清单」 | `App.tsx` / `MainLayout.tsx` |
| 页面 | `src/pages/ChecklistPage.tsx` | Tabs + 多字段新建弹窗 + 分组卡片 + 删除 |
| Hook | `src/hooks/use-checklist.ts` | 加载/创建/删除模块·字段·要点 |
| Service | `src/services/checklist.ts` | list / create / remove / removeModule / removeCheckPoint |
| 类型 | `src/types/api.ts` | Tag / Checklist / CreateChecklistDto / DeleteModuleDto |

### 页面交互
1. 顶部 Tabs：全部 + 各 checklist 标签；右侧「新建清单」
2. 新建 Modal：标签、模块名；字段可动态增删，每个字段下可动态增删检查要点
3. 列表：按「标签 + 模块名」分组；卡片展示字段与要点
4. 删除：模块标题旁删整个模块；卡片右上角删字段；要点旁删单条要点
