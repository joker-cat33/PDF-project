-- 客户PDF文档管理系统 - 数据库表结构

-- 客户表
CREATE TABLE IF NOT EXISTS customers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    contact_person TEXT DEFAULT '',
    email TEXT DEFAULT '',
    phone TEXT DEFAULT '',
    notes TEXT DEFAULT '',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 文档表
CREATE TABLE IF NOT EXISTS documents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    filename TEXT NOT NULL,           -- 存储时的 UUID 文件名
    original_name TEXT NOT NULL,      -- 用户上传的原始文件名
    file_size INTEGER NOT NULL,       -- 文件大小（字节）
    customer_id INTEGER,              -- 关联客户，允许为空
    customer_name TEXT DEFAULT '',    -- 冗余客户名称，删除客户后仍可显示
    upload_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    file_path TEXT NOT NULL,          -- 服务器上的相对路径
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL
);

-- 索引：加速按客户ID和文件名搜索
CREATE INDEX IF NOT EXISTS idx_documents_customer_id ON documents(customer_id);
CREATE INDEX IF NOT EXISTS idx_documents_original_name ON documents(original_name);
