/**
 * 客户管理路由
 * 提供客户的增删改查接口
 */
const express = require('express');
const { queryAll, queryOne, run, transaction } = require('../db/database');

const router = express.Router();

// ==================== 辅助函数 ====================

/** 映射客户行数据 */
function mapCustomer(row) {
  return {
    id: row.id,
    name: row.name,
    contactPerson: row.contact_person || '',
    email: row.email || '',
    phone: row.phone || '',
    notes: row.notes || '',
    documentCount: row.document_count || 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// ==================== API 路由 ====================

/**
 * GET /api/customers
 * 获取客户列表，支持搜索和分页
 */
router.get('/', (req, res) => {
  try {
    const { q = '', page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const conditions = [];
    const params = [];

    if (q.trim()) {
      conditions.push('(c.name LIKE ? OR c.contact_person LIKE ? OR c.email LIKE ?)');
      const keyword = `%${q.trim()}%`;
      params.push(keyword, keyword, keyword);
    }

    const whereClause = conditions.length > 0 ? `AND ${conditions.join(' AND ')}` : '';

    // 获取总数
    const countResult = queryOne(
      `SELECT COUNT(*) as total FROM customers WHERE 1=1 ${whereClause.replace(/c\./g, '')}`,
      params
    );
    const total = countResult ? countResult.total : 0;

    // 获取分页数据（含关联文档数量）
    const dataParams = [...params, parseInt(limit), offset];
    const rows = queryAll(
      `SELECT c.*, COUNT(d.id) as document_count
       FROM customers c
       LEFT JOIN documents d ON c.id = d.customer_id
       WHERE 1=1 ${whereClause}
       GROUP BY c.id
       ORDER BY c.created_at DESC
       LIMIT ? OFFSET ?`,
      dataParams
    );

    res.json({
      data: rows.map(mapCustomer),
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (err) {
    console.error('[客户列表] 查询失败:', err.message);
    res.status(500).json({ error: '获取客户列表失败' });
  }
});

/**
 * GET /api/customers/all
 * 获取全部客户（不分页），供前端下拉选择使用
 */
router.get('/all', (req, res) => {
  try {
    const rows = queryAll('SELECT id, name FROM customers ORDER BY name ASC');
    res.json(rows.map((r) => ({ id: r.id, name: r.name })));
  } catch (err) {
    console.error('[全部客户] 查询失败:', err.message);
    res.status(500).json({ error: '获取客户列表失败' });
  }
});

/**
 * GET /api/customers/:id
 * 获取单个客户详情
 */
router.get('/:id', (req, res) => {
  try {
    const row = queryOne(
      `SELECT c.*, COUNT(d.id) as document_count
       FROM customers c
       LEFT JOIN documents d ON c.id = d.customer_id
       WHERE c.id = ?
       GROUP BY c.id`,
      [parseInt(req.params.id)]
    );

    if (!row) {
      return res.status(404).json({ error: '客户不存在' });
    }
    res.json(mapCustomer(row));
  } catch (err) {
    console.error('[客户详情] 查询失败:', err.message);
    res.status(500).json({ error: '获取客户信息失败' });
  }
});

/**
 * POST /api/customers
 * 创建新客户
 */
router.post('/', (req, res) => {
  try {
    const { name, contactPerson = '', email = '', phone = '', notes = '' } = req.body;

    // 校验必填字段
    if (!name || !name.trim()) {
      return res.status(400).json({ error: '客户名称不能为空' });
    }

    // 校验邮箱格式
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: '邮箱格式不正确' });
    }

    const result = run(
      `INSERT INTO customers (name, contact_person, email, phone, notes)
       VALUES (?, ?, ?, ?, ?)`,
      [name.trim(), contactPerson, email, phone, notes]
    );

    const newCustomer = queryOne('SELECT * FROM customers WHERE id = ?', [result.lastInsertRowid]);
    res.status(201).json(mapCustomer(newCustomer));
  } catch (err) {
    console.error('[创建客户] 失败:', err.message);
    res.status(500).json({ error: '创建客户失败' });
  }
});

/**
 * PUT /api/customers/:id
 * 更新客户信息
 */
router.put('/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const existing = queryOne('SELECT * FROM customers WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: '客户不存在' });
    }

    const { name, contactPerson, email, phone, notes } = req.body;

    // 校验必填字段
    if (name !== undefined && !name.trim()) {
      return res.status(400).json({ error: '客户名称不能为空' });
    }

    // 校验邮箱格式
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: '邮箱格式不正确' });
    }

    const newName = name !== undefined ? name.trim() : existing.name;
    const newContactPerson = contactPerson !== undefined ? contactPerson : existing.contact_person;
    const newEmail = email !== undefined ? email : existing.email;
    const newPhone = phone !== undefined ? phone : existing.phone;
    const newNotes = notes !== undefined ? notes : existing.notes;

    run(
      `UPDATE customers
       SET name = ?, contact_person = ?, email = ?, phone = ?, notes = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [newName, newContactPerson, newEmail, newPhone, newNotes, id]
    );

    // 如果客户名称变更，同步更新 documents 表中的冗余字段
    if (newName !== existing.name) {
      run('UPDATE documents SET customer_name = ? WHERE customer_id = ?', [newName, id]);
    }

    const updated = queryOne('SELECT * FROM customers WHERE id = ?', [id]);
    res.json(mapCustomer(updated));
  } catch (err) {
    console.error('[更新客户] 失败:', err.message);
    res.status(500).json({ error: '更新客户失败' });
  }
});

/**
 * DELETE /api/customers/:id
 * 删除客户（关联文档的 customer_id 自动设为 NULL）
 */
router.delete('/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const existing = queryOne('SELECT * FROM customers WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: '客户不存在' });
    }

    run('DELETE FROM customers WHERE id = ?', [id]);
    res.json({ message: '删除成功' });
  } catch (err) {
    console.error('[删除客户] 失败:', err.message);
    res.status(500).json({ error: '删除客户失败' });
  }
});

module.exports = router;
