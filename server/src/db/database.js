/**
 * 数据库初始化模块
 * 使用 sql.js（纯 JavaScript SQLite 实现，无需原生编译）
 * 数据持久化到 data.db 文件
 */
const initSqlJs = require('sql.js');
const path = require('path');
const fs = require('fs');

const DB_PATH = path.join(__dirname, '..', '..', 'data.db');

let db = null;

/**
 * 保存数据库到文件
 */
function saveToFile() {
  if (!db) return;
  try {
    const data = db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(DB_PATH, buffer);
  } catch (err) {
    console.error('[数据库] 保存失败:', err.message);
  }
}

/**
 * 初始化数据库：加载或创建 data.db，执行 schema
 */
async function initDatabase() {
  const SQL = await initSqlJs();

  // 如果已有数据库文件，加载它；否则创建新库
  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(fileBuffer);
    console.log('[数据库] 已加载现有数据库');
  } else {
    db = new SQL.Database();
    console.log('[数据库] 已创建新数据库');
  }

  // 启用外键约束（sql.js 默认不启用）
  db.run('PRAGMA foreign_keys = ON');

  // 执行 schema
  const schemaPath = path.join(__dirname, 'schema.sql');
  const schema = fs.readFileSync(schemaPath, 'utf-8');
  db.run(schema);
  saveToFile();
  console.log('[数据库] 表结构初始化完成');
}

/**
 * 获取数据库实例
 */
function getDb() {
  if (!db) throw new Error('数据库未初始化，请先调用 initDatabase()');
  return db;
}

/**
 * 辅助：执行查询并返回所有行（数组形式）
 * @param {string} sql - SQL 语句
 * @param {Array} params - 参数数组
 * @returns {Array<object>} 行对象数组
 */
function queryAll(sql, params = []) {
  const stmt = db.prepare(sql);
  if (params.length > 0) stmt.bind(params);
  const results = [];
  while (stmt.step()) {
    results.push(stmt.getAsObject());
  }
  stmt.free();
  return results;
}

/**
 * 辅助：执行查询并返回第一行
 * @param {string} sql
 * @param {Array} params
 * @returns {object|null}
 */
function queryOne(sql, params = []) {
  const stmt = db.prepare(sql);
  if (params.length > 0) stmt.bind(params);
  let result = null;
  if (stmt.step()) {
    result = stmt.getAsObject();
  }
  stmt.free();
  return result;
}

/**
 * 辅助：执行写操作（INSERT/UPDATE/DELETE）
 * @param {string} sql
 * @param {Array} params
 * @returns {{ changes: number, lastInsertRowid: number }}
 */
function run(sql, params = []) {
  db.run(sql, params);
  const lastId = db.exec('SELECT last_insert_rowid() as id');
  const rowid = lastId[0]?.values[0]?.[0] ?? 0;
  saveToFile(); // 写操作后自动保存
  return {
    changes: db.getRowsModified(),
    lastInsertRowid: rowid,
  };
}

/**
 * 辅助：事务执行 — 多个写操作合并为一次保存
 * @param {Function} fn - 接收 { run, queryOne, queryAll } 的函数
 */
function transaction(fn) {
  db.run('BEGIN TRANSACTION');
  try {
    // 事务内使用的 run：不自动保存，由 COMMIT 后统一保存
    fn({ run: runInTransaction, queryOne, queryAll });
    db.run('COMMIT');
    saveToFile();
  } catch (err) {
    db.run('ROLLBACK');
    throw err;
  }
}

/**
 * 事务内的写操作：不触发 saveToFile，由事务统一保存
 */
function runInTransaction(sql, params = []) {
  db.run(sql, params);
  const lastId = db.exec('SELECT last_insert_rowid() as id');
  const rowid = lastId[0]?.values[0]?.[0] ?? 0;
  return {
    changes: db.getRowsModified(),
    lastInsertRowid: rowid,
  };
}

module.exports = { initDatabase, getDb, saveToFile, queryAll, queryOne, run, transaction };
