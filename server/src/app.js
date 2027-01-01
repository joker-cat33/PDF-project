/**
 * Express 应用入口
 * 配置中间件、路由和全局错误处理
 */
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

// 路由将在数据库初始化后挂载
let documentsRouter;
let customersRouter;
let statsRouter;

const app = express();
const PORT = process.env.PORT || 3001;

// --------------- 中间件配置 ---------------

// CORS 跨域支持
app.use(cors());

// 解析 JSON 请求体（最大 10MB，应对批量删除等场景）
app.use(express.json({ limit: '10mb' }));

// 解析 URL 编码的请求体
app.use(express.urlencoded({ extended: true }));

// --------------- 启动服务 ---------------

async function start() {
  // 初始化数据库
  const { initDatabase } = require('./db/database');
  await initDatabase();

  // 确保 uploads 目录存在
  const uploadsDir = path.join(__dirname, '..', 'uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  // 数据库就绪后再加载路由
  documentsRouter = require('./routes/documents');
  customersRouter = require('./routes/customers');
  statsRouter = require('./routes/stats');

  // 挂载路由
  app.use('/api/documents', documentsRouter);
  app.use('/api/customers', customersRouter);
  app.use('/api/stats', statsRouter);

  // --------------- 全局错误处理 ---------------
  app.use((err, req, res, next) => {
    console.error(`[错误] ${err.message}`);

    // multer 文件大小超限
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: '文件大小超过限制，最大允许 50MB' });
    }
    // multer 字段名不匹配
    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({ error: '上传字段名称不正确，请使用 files 字段' });
    }
    // multer 文件数量超限
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({ error: '单次最多上传 20 个文件' });
    }
    // multer 文件类型过滤拒绝（fileFilter 返回 error）
    if (err.message === '仅支持上传 PDF 文件') {
      return res.status(400).json({ error: '仅支持上传 PDF 文件' });
    }

    res.status(err.status || 500).json({
      error: err.message || '服务器内部错误',
    });
  });

  app.listen(PORT, () => {
    console.log(`[服务] 后端服务已启动: http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('[启动] 服务启动失败:', err);
  process.exit(1);
});
