# 外贸工作台

面向外贸业务的日常协作与管理工具。

技术栈：前端 Vite + React 18 + Ant Design 5 + TailwindCSS v4；后端 NestJS 10 + Prisma + MySQL。包管理器统一使用 **pnpm**。

---

## 环境要求

| 工具 | 说明 |
|------|------|
| Node.js | 建议 20 LTS 及以上 |
| pnpm | 包管理器（`npm i -g pnpm`） |
| MySQL | 本地或远程均可，字符集建议 `utf8mb4` |

---

## 一、克隆与安装依赖

```bash
# 进入项目根目录后，分别安装前后端依赖
cd backend
pnpm install

cd ../frontend
pnpm install
```

---

## 二、配置环境变量

### 后端

复制示例文件并按实际环境修改：

```bash
cd backend
copy .env.example .env
# macOS / Linux：cp .env.example .env
```

编辑 `backend/.env`：

```env
# MySQL 连接（按实际用户名、密码、库名修改）
DATABASE_URL="mysql://root:password@localhost:3306/my_trade_workstation"

# 后端服务端口
PORT=3000

# 笔记本图片上传（可选，有默认值）
UPLOAD_DIR=uploads
UPLOAD_MAX_SIZE=5242880
UPLOAD_BASE_URL=/uploads/notebooks
```

请先在 MySQL 中创建对应数据库（如 `my_trade_workstation`）。

### 前端

开发时 Vite 已将 `/api`、`/uploads` 代理到 `http://localhost:3000`。笔记本插图会在浏览器端先压缩再上传。

可选：复制 `frontend/.env.example` 为 `.env`：

```env
# 需与后端 UPLOAD_MAX_SIZE 一致（字节），默认 5MB
VITE_UPLOAD_MAX_SIZE=5242880
```

---

## 三、数据库同步

首次启动或修改 `prisma/schema.prisma` 后执行：

```bash
cd backend
pnpm prisma db push
# 或：pnpm prisma:push

# 写入默认自查标签（报价单/商务邮件/PI/PPT）
pnpm prisma db seed
```

如需重新生成 Prisma Client：

```bash
pnpm prisma:generate
```

---

## 四、启动后端

打开一个终端：

```bash
cd backend
pnpm start:dev
```

成功后日志类似：

```text
[Bootstrap] 服务已启动 → http://localhost:3000/api
```

| 项 | 地址 |
|----|------|
| 接口前缀 | http://localhost:3000/api |
| 健康检查示例 | 直接访问上述前缀下的具体路由 |

---

## 五、启动前端

再开一个终端：

```bash
cd frontend
pnpm dev
```

默认地址一般为：

```text
http://localhost:5173
```

前端请求 `/api/*` 会由 Vite 代理到后端 `http://localhost:3000`。

---

## 常用命令速查

| 场景 | 命令 |
|------|------|
| 后端开发启动 | `cd backend && pnpm start:dev` |
| 前端开发启动 | `cd frontend && pnpm dev` |
| 数据库同步 | `cd backend && pnpm prisma db push` |
| 后端生产构建 | `cd backend && pnpm build` |
| 后端生产启动 | `cd backend && pnpm start:prod` |
| 前端生产构建 | `cd frontend && pnpm build` |

---

## 启动顺序建议

1. 确保 MySQL 已运行，且 `.env` 中 `DATABASE_URL` 正确  
2. `pnpm prisma db push`（首次或 schema 变更后）  
3. 启动后端：`pnpm start:dev`  
4. 启动前端：`pnpm dev`  
5. 浏览器打开 http://localhost:5173  

前后端需各开一个终端窗口，保持运行即可热更新开发。
