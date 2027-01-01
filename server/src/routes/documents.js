/**
 * 文档管理路由
 * 提供 PDF 文档的上传、查询、预览、删除接口
 */
const express = require('express');
const path = require('path');
const fs = require('fs');
const { queryAll, queryOne, run, transaction } = require('../db/database');
const upload = require('../middleware/upload');

const router = express.Router();

// ==================== 辅助函数 ====================

/** 从数据库行映射为响应对象 */
function mapDocument(row) {
  return {
    id: row.id,
    originalName: row.original_name,
    filename: row.filename,
    fileSize: row.file_size,
    fileSizeFormatted: formatFileSize(row.file_size),
    customerId: row.customer_id,
    customerName: row.customer_name,
    uploadTime: row.upload_time,
    filePath: row.file_path,
  };
}

/** 格式化文件大小为可读字符串 */
function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

// ==================== API 路由 ====================

/**
 * GET /api/documents
 * 获取文档列表，支持搜索、客户筛选和分页
 */
router.get('/', (req, res) => {
  try {
    const { q = '', customer_id, page = 1, limit = 12 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    // 构建查询条件
    const conditions = [];
    const params = [];

    if (q.trim()) {
      conditions.push('(original_name LIKE ? OR customer_name LIKE ?)');
      const keyword = `%${q.trim()}%`;
      params.push(keyword, keyword);
    }

    if (customer_id) {
      conditions.push('customer_id = ?');
      params.push(parseInt(customer_id));
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    // 获取总数
    const countResult = queryOne(
      `SELECT COUNT(*) as total FROM documents ${whereClause}`,
      params
    );
    const total = countResult ? countResult.total : 0;

    // 获取分页数据
    const dataParams = [
      ...params,
      parseInt(limit),
      offset,
    ];
    const rows = queryAll(
      `SELECT * FROM documents ${whereClause} ORDER BY upload_time DESC LIMIT ? OFFSET ?`,
      dataParams
    );

    res.json({
      data: rows.map(mapDocument),
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (err) {
    console.error('[文档列表] 查询失败:', err.message);
    res.status(500).json({ error: '获取文档列表失败' });
  }
});

/**
 * GET /api/documents/:id
 * 获取单个文档的元数据
 */
router.get('/:id', (req, res) => {
  try {
    const row = queryOne('SELECT * FROM documents WHERE id = ?', [parseInt(req.params.id)]);
    if (!row) {
      return res.status(404).json({ error: '文档不存在' });
    }
    res.json(mapDocument(row));
  } catch (err) {
    console.error('[文档详情] 查询失败:', err.message);
    res.status(500).json({ error: '获取文档信息失败' });
  }
});

/**
 * GET /api/documents/:id/file
 * 流式传输 PDF 文件内容，供前端 react-pdf 预览
 */
router.get('/:id/file', (req, res) => {
  try {
    const row = queryOne('SELECT * FROM documents WHERE id = ?', [parseInt(req.params.id)]);
    if (!row) {
      return res.status(404).json({ error: '文档不存在' });
    }

    const filePath = path.resolve(row.file_path);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: '文件已被删除或移动' });
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(row.original_name)}"`);
    res.setHeader('Cache-Control', 'public, max-age=3600');

    const stream = fs.createReadStream(filePath);
    stream.on('error', () => {
      res.status(500).json({ error: '读取文件失败' });
    });
    stream.pipe(res);
  } catch (err) {
    console.error('[文件传输] 失败:', err.message);
    res.status(500).json({ error: '获取文件失败' });
  }
});

/**
 * POST /api/documents/upload
 * 上传一个或多个 PDF 文档
 */
router.post('/upload', upload.array('files', 20), (req, res) => {
  try {
    const { customer_id } = req.body;
    const files = req.files;

    if (!files || files.length === 0) {
      return res.status(400).json({ error: '请选择要上传的 PDF 文件' });
    }

    // 修复 multer 对中文文件名的 latin1 解码问题
    // 浏览器以 UTF-8 编码文件名，但 multer 按 latin1 解析，需手动转回 UTF-8
    for (const file of files) {
      file.originalname = Buffer.from(file.originalname, 'latin1').toString('utf8');
    }

    // 查询客户名称
    let customerName = '';
    if (customer_id) {
      const customer = queryOne('SELECT name FROM customers WHERE id = ?', [parseInt(customer_id)]);
      if (customer) {
        customerName = customer.name;
      }
    }

    // 批量插入文档记录（事务）
    const results = [];
    transaction(({ run: dbRun }) => {
      for (const file of files) {
        const result = dbRun(
          `INSERT INTO documents (filename, original_name, file_size, customer_id, customer_name, file_path)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [
            file.filename,
            file.originalname,
            file.size,
            customer_id ? parseInt(customer_id) : null,
            customerName,
            file.path,
          ]
        );
        results.push({
          id: result.lastInsertRowid,
          originalName: file.originalname,
          fileSize: file.size,
          fileSizeFormatted: formatFileSize(file.size),
        });
      }
    });

    res.status(201).json({ message: '上传成功', documents: results });
  } catch (err) {
    console.error('[文档上传] 失败:', err.message);
    res.status(500).json({ error: '上传文档失败' });
  }
});

/**
 * DELETE /api/documents/:id
 * 删除单个文档（同时删除文件）
 */
router.delete('/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const row = queryOne('SELECT * FROM documents WHERE id = ?', [id]);
    if (!row) {
      return res.status(404).json({ error: '文档不存在' });
    }

    // 先删除数据库记录
    run('DELETE FROM documents WHERE id = ?', [id]);

    // 再删除文件系统上的文件
    try {
      if (fs.existsSync(row.file_path)) {
        fs.unlinkSync(row.file_path);
      }
    } catch (fsErr) {
      console.error('[文件删除] 文件系统删除失败:', fsErr.message);
    }

    res.json({ message: '删除成功' });
  } catch (err) {
    console.error('[文档删除] 失败:', err.message);
    res.status(500).json({ error: '删除文档失败' });
  }
});

/**
 * POST /api/documents/batch-delete
 * 批量删除文档
 */
router.post('/batch-delete', (req, res) => {
  try {
    const { ids } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ error: '请提供要删除的文档 ID 列表' });
    }

    // 先查询所有要删除的文档（获取文件路径）
    const numericIds = ids.map((id) => parseInt(id));
    const placeholders = numericIds.map(() => '?').join(',');
    const rows = queryAll(
      `SELECT * FROM documents WHERE id IN (${placeholders})`,
      numericIds
    );

    // 删除数据库记录（事务）
    transaction(({ run: dbRun }) => {
      for (const id of numericIds) {
        dbRun('DELETE FROM documents WHERE id = ?', [id]);
      }
    });

    // 删除文件
    for (const row of rows) {
      try {
        if (fs.existsSync(row.file_path)) {
          fs.unlinkSync(row.file_path);
        }
      } catch (fsErr) {
        console.error(`[批量删除] 文件 ${row.filename} 删除失败:`, fsErr.message);
      }
    }

    res.json({ message: `成功删除 ${ids.length} 个文档` });
  } catch (err) {
    console.error('[批量删除] 失败:', err.message);
    res.status(500).json({ error: '批量删除失败' });
  }
});

module.exports = router;
