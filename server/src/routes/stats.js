/**
 * 仪表盘统计路由
 * 提供首页仪表盘的聚合统计数据
 */
const express = require('express');
const { queryOne, queryAll } = require('../db/database');

const router = express.Router();

/**
 * GET /api/stats
 * 返回仪表盘所需的统计数据
 */
router.get('/', (req, res) => {
  try {
    // 文档总数和总大小
    const docStats = queryOne(
      'SELECT COUNT(*) as totalDocs, COALESCE(SUM(file_size), 0) as totalSize FROM documents'
    );

    // 客户总数
    const custStats = queryOne('SELECT COUNT(*) as totalCustomers FROM customers');

    // 本月上传量
    const monthStats = queryOne(
      `SELECT COUNT(*) as monthUploads FROM documents
       WHERE strftime('%Y-%m', upload_time) = strftime('%Y-%m', 'now')`
    );

    // 最近上传的 5 个文档
    const recentDocs = queryAll(
      `SELECT d.*, c.name as cust_name
       FROM documents d
       LEFT JOIN customers c ON d.customer_id = c.id
       ORDER BY d.upload_time DESC
       LIMIT 5`
    );

    // 格式化文件总大小
    const totalSize = docStats?.totalSize || 0;
    let totalSizeFormatted;
    if (totalSize < 1024) totalSizeFormatted = `${totalSize} B`;
    else if (totalSize < 1024 * 1024) totalSizeFormatted = `${(totalSize / 1024).toFixed(1)} KB`;
    else if (totalSize < 1024 * 1024 * 1024) totalSizeFormatted = `${(totalSize / (1024 * 1024)).toFixed(1)} MB`;
    else totalSizeFormatted = `${(totalSize / (1024 * 1024 * 1024)).toFixed(2)} GB`;

    res.json({
      totalDocs: docStats?.totalDocs || 0,
      totalCustomers: custStats?.totalCustomers || 0,
      totalSize: totalSizeFormatted,
      monthUploads: monthStats?.monthUploads || 0,
      recentUploads: recentDocs.map((d) => ({
        id: d.id,
        originalName: d.original_name,
        fileSize: d.file_size,
        customerName: d.customer_name || d.cust_name || '未关联',
        uploadTime: d.upload_time,
      })),
    });
  } catch (err) {
    console.error('[统计数据] 查询失败:', err.message);
    res.status(500).json({ error: '获取统计数据失败' });
  }
});

module.exports = router;
