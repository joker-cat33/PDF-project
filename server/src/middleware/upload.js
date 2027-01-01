/**
 * multer 文件上传中间件配置
 * - 仅允许 PDF 文件
 * - 文件大小限制 50MB
 * - 使用 UUID 重命名避免文件名冲突
 */
const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const MAX_FILE_SIZE = parseInt(process.env.MAX_FILE_SIZE) || 50 * 1024 * 1024; // 50MB

// 存储配置：保存到 uploads 目录，使用 UUID + 原始扩展名
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadsDir = path.join(__dirname, '..', '..', 'uploads');
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${uuidv4()}${ext}`);
  },
});

// 文件过滤器：只允许 PDF
const fileFilter = (req, file, cb) => {
  if (file.mimetype === 'application/pdf') {
    cb(null, true);
  } else {
    cb(new Error('仅支持上传 PDF 文件'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE,       // 单个文件最大 50MB
    files: 20,                     // 单次最多上传 20 个文件
  },
});

module.exports = upload;
