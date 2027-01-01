/**
 * API 服务模块
 * 封装 axios 请求，统一错误处理和接口调用
 */
import axios from 'axios';

// 创建 axios 实例，Vite 代理会自动转发 /api 到后端
const client = axios.create({
  baseURL: '/api',
  timeout: 60000, // 上传大文件时需要较长超时
});

// ---------- 响应拦截器：统一错误处理 ----------
client.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.error || error.message || '网络请求失败，请稍后重试';
    console.error('[API 错误]', message);
    // 错误统一抛出，由调用方处理
    return Promise.reject(new Error(message));
  }
);

// ==================== 文档相关 API ====================

/**
 * 获取文档列表（含搜索和分页）
 */
export function getDocuments(params = {}) {
  return client.get('/documents', { params }).then((res) => res.data);
}

/**
 * 获取单个文档元数据
 */
export function getDocument(id) {
  return client.get(`/documents/${id}`).then((res) => res.data);
}

/**
 * 获取 PDF 文件预览 URL
 * 返回后端流式传输地址
 */
export function getDocumentFileUrl(id) {
  return `/api/documents/${id}/file`;
}

/**
 * 上传 PDF 文档（支持批量）
 * @param {FormData} formData - 包含 files 和可选的 customer_id
 * @param {Function} onProgress - 上传进度回调 (0-100)
 */
export function uploadDocuments(formData, onProgress) {
  return client
    .post('/documents/upload', formData, {
      // 不设置 Content-Type，让浏览器自动生成带 boundary 的 multipart/form-data
      onUploadProgress: (progressEvent) => {
        if (onProgress && progressEvent.total) {
          const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          onProgress(percent);
        }
      },
    })
    .then((res) => res.data);
}

/**
 * 删除单个文档
 */
export function deleteDocument(id) {
  return client.delete(`/documents/${id}`).then((res) => res.data);
}

/**
 * 批量删除文档
 */
export function batchDeleteDocuments(ids) {
  return client.post('/documents/batch-delete', { ids }).then((res) => res.data);
}

// ==================== 客户相关 API ====================

/**
 * 获取客户列表（分页）
 */
export function getCustomers(params = {}) {
  return client.get('/customers', { params }).then((res) => res.data);
}

/**
 * 获取全部客户（不分页，供下拉选择使用）
 */
export function getAllCustomers() {
  return client.get('/customers/all').then((res) => res.data);
}

/**
 * 创建新客户
 */
export function createCustomer(data) {
  return client.post('/customers', data).then((res) => res.data);
}

/**
 * 更新客户信息
 */
export function updateCustomer(id, data) {
  return client.put(`/customers/${id}`, data).then((res) => res.data);
}

/**
 * 删除客户
 */
export function deleteCustomer(id) {
  return client.delete(`/customers/${id}`).then((res) => res.data);
}

// ==================== 统计 API ====================

/**
 * 获取仪表盘统计数据
 */
export function getStats() {
  return client.get('/stats').then((res) => res.data);
}
