# 客户PDF文档管理系统

基于 Web 的客户 PDF 文档管理系统，支持文档上传、在线预览、搜索和管理。

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端 | React 18 + Vite + Tailwind CSS + react-pdf |
| 后端 | Node.js + Express 4 |
| 数据库 | SQLite (better-sqlite3) |
| 文件存储 | 本地文件系统 |

## 项目结构

```
pdf-manager/
├── client/                  # React 前端
│   ├── src/
│   │   ├── components/      # 可复用组件（Layout, Sidebar, 弹窗等）
│   │   ├── pages/           # 页面组件（Dashboard, Documents, Customers）
│   │   ├── services/        # API 请求封装
│   │   └── main.jsx         # 入口文件
│   └── package.json
├── server/                  # Express 后端
│   ├── src/
│   │   ├── routes/          # API 路由（documents, customers, stats）
│   │   ├── middleware/       # 中间件（multer 上传配置）
│   │   ├── db/              # 数据库初始化与 schema
│   │   └── app.js           # 应用入口
│   ├── uploads/             # PDF 文件存储目录
│   └── package.json
└── README.md
```

## 快速开始

### 环境要求

- Node.js >= 18
- npm >= 9

### 一键启动（Windows）

双击项目根目录下的 `启动.bat`，脚本会自动检查依赖、启动后端和前端，并在服务就绪后打开浏览器：

- 前端：http://localhost:5173
- 后端：http://localhost:3001

关闭弹出的两个命令行窗口即可停止服务。如果服务已在运行，脚本会直接打开浏览器，不会重复启动；命令行运行时可加 `/nobrowser` 参数跳过打开浏览器。

### 1. 启动后端

```bash
cd server
npm install
npm run dev
```

后端服务运行在 `http://localhost:3001`，数据库文件 `data.db` 和 `uploads/` 目录会自动创建。

### 2. 启动前端

```bash
cd client
npm install
npm run dev
```

前端开发服务器运行在 `http://localhost:5173`，会自动代理 API 请求到后端。

### 3. 访问系统

浏览器打开 `http://localhost:5173` 即可使用。

## 功能说明

### 仪表盘
- 查看文档总数、客户总数、存储空间、本月上传量
- 最近上传记录快速预览

### 文档管理
- **上传**：支持拖拽/点击选择 PDF 文件，单文件最大 50MB，单次最多 20 个文件
- **预览**：点击文档弹出全屏预览，支持分页、缩放、键盘翻页（← →）
- **搜索**：按文件名或客户名称模糊搜索
- **筛选**：按客户筛选文档
- **视图**：卡片网格 / 表格视图切换
- **删除**：支持单个删除和批量删除
- **分页**：每页 12 条文档

### 客户管理
- 客户的增删改查
- 客户信息包含：名称（必填）、联系人、邮箱、电话、备注
- 关联文档数量显示
- 删除客户时关联文档自动解除关联

## API 接口

### 文档接口 `/api/documents`

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | / | 文档列表（支持 `?q=&customer_id=&page=&limit=`） |
| GET | /:id | 文档元数据 |
| GET | /:id/file | 流式传输 PDF（预览） |
| POST | /upload | 上传文档（multipart/form-data） |
| DELETE | /:id | 删除文档 |
| POST | /batch-delete | 批量删除 `{ ids: [] }` |

### 客户接口 `/api/customers`

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | / | 客户列表 |
| GET | /all | 全部客户（下拉选择用） |
| POST | / | 创建客户 |
| PUT | /:id | 更新客户 |
| DELETE | /:id | 删除客户 |

### 统计接口 `/api/stats`

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | / | 仪表盘统计数据 |

## 生产部署

```bash
# 构建前端
cd client && npm run build

# 将构建产物复制到后端静态目录
# 或者配置 Nginx 反向代理

# 启动后端
cd server && npm start
```
