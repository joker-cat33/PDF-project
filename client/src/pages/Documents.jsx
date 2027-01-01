import { useState, useEffect, useCallback } from 'react';
import {
  Search, Upload, Trash2, Grid3X3, List, Filter, X, Loader, FileText,
} from 'lucide-react';
import { getDocuments, deleteDocument, batchDeleteDocuments, getAllCustomers } from '../services/api';
import DocumentCard from '../components/DocumentCard';
import UploadModal from '../components/UploadModal';
import PDFPreviewModal from '../components/PDFPreviewModal';
import ConfirmDialog from '../components/ConfirmDialog';
import Pagination from '../components/Pagination';

/**
 * 文档管理页面
 * 支持卡片/表格视图切换、搜索、客户筛选、批量操作
 */
export default function Documents() {
  // 数据状态
  const [documents, setDocuments] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // 搜索和筛选
  const [query, setQuery] = useState('');
  const [customerFilter, setCustomerFilter] = useState('');
  const [customers, setCustomers] = useState([]);

  // 视图模式
  const [viewMode, setViewMode] = useState('card'); // 'card' | 'table'

  // 选择和批量操作
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [deleteConfirm, setDeleteConfirm] = useState({ open: false, ids: [], isBatch: false });
  const [deleting, setDeleting] = useState(false);

  // 弹窗状态
  const [uploadOpen, setUploadOpen] = useState(false);
  const [previewDoc, setPreviewDoc] = useState(null);

  // 加载文档列表
  const loadDocuments = useCallback(async (page = 1) => {
    try {
      setLoading(true);
      setError('');
      const data = await getDocuments({
        page,
        limit: 12,
        q: query,
        customer_id: customerFilter || undefined,
      });
      setDocuments(data.data);
      setPagination(data.pagination);
      setSelectedIds(new Set()); // 切换页面时清空选择
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [query, customerFilter]);

  // 加载客户列表（筛选下拉）
  useEffect(() => {
    getAllCustomers().then(setCustomers).catch(() => {});
  }, []);

  // 搜索和筛选变化时重新加载
  useEffect(() => {
    loadDocuments(1);
  }, [loadDocuments]);

  // 切换选择
  function toggleSelect(id) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  // 全选/取消全选
  function toggleSelectAll() {
    if (selectedIds.size === documents.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(documents.map((d) => d.id)));
    }
  }

  // 打开删除确认
  function confirmDelete(id) {
    setDeleteConfirm({ open: true, ids: [id], isBatch: false });
  }

  function confirmBatchDelete() {
    if (selectedIds.size === 0) return;
    setDeleteConfirm({ open: true, ids: Array.from(selectedIds), isBatch: true });
  }

  // 执行删除
  async function handleDelete() {
    try {
      setDeleting(true);
      if (deleteConfirm.isBatch) {
        await batchDeleteDocuments(deleteConfirm.ids);
      } else {
        await deleteDocument(deleteConfirm.ids[0]);
      }
      setDeleteConfirm({ open: false, ids: [], isBatch: false });
      setSelectedIds(new Set());
      loadDocuments(pagination.page);
    } catch (err) {
      setError(err.message);
    } finally {
      setDeleting(false);
    }
  }

  // 分页变更
  function handlePageChange(page) {
    loadDocuments(page);
  }

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-6">文档管理</h2>

      {/* ====== 工具栏 ====== */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        {/* 搜索框 */}
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索文件名或客户名称..."
            className="w-full pl-10 pr-10 py-2.5 border border-gray-300 rounded-lg text-sm
                       focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              <X size={16} />
            </button>
          )}
        </div>

        {/* 客户筛选 */}
        <div className="relative">
          <Filter size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <select
            value={customerFilter}
            onChange={(e) => setCustomerFilter(e.target.value)}
            className="pl-10 pr-8 py-2.5 border border-gray-300 rounded-lg text-sm appearance-none
                       bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
          >
            <option value="">全部客户</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

        {/* 操作按钮 */}
        <div className="flex gap-2">
          {/* 批量删除 */}
          {selectedIds.size > 0 && (
            <button
              onClick={confirmBatchDelete}
              className="flex items-center gap-2 px-4 py-2.5 bg-red-600 text-white text-sm font-medium
                         rounded-lg hover:bg-red-700 transition-colors"
            >
              <Trash2 size={16} />
              删除 ({selectedIds.size})
            </button>
          )}

          {/* 上传按钮 */}
          <button
            onClick={() => setUploadOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white text-sm font-medium
                       rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Upload size={16} />
            上传文档
          </button>

          {/* 视图切换 */}
          <div className="flex border border-gray-300 rounded-lg overflow-hidden">
            <button
              onClick={() => setViewMode('card')}
              className={`p-2.5 ${viewMode === 'card' ? 'bg-blue-50 text-blue-600' : 'bg-white text-gray-500 hover:bg-gray-50'}`}
              title="卡片视图"
            >
              <Grid3X3 size={16} />
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`p-2.5 ${viewMode === 'table' ? 'bg-blue-50 text-blue-600' : 'bg-white text-gray-500 hover:bg-gray-50'}`}
              title="表格视图"
            >
              <List size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* ====== 内容区域 ====== */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <Loader className="animate-spin text-blue-600" size={32} />
        </div>
      ) : error ? (
        <div className="text-center py-16">
          <p className="text-red-500 mb-4">{error}</p>
          <button
            onClick={() => loadDocuments(pagination.page)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
          >
            重试
          </button>
        </div>
      ) : documents.length === 0 ? (
        <div className="text-center py-16">
          <FileText size={48} className="mx-auto mb-4 text-gray-300" />
          <p className="text-gray-500 mb-4">暂无文档，请上传 PDF 文件</p>
          <button
            onClick={() => setUploadOpen(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
          >
            上传第一个文档
          </button>
        </div>
      ) : viewMode === 'card' ? (
        /* ====== 卡片视图 ====== */
        <>
          {/* 全选控制 */}
          <div className="flex items-center gap-2 mb-4">
            <input
              type="checkbox"
              checked={selectedIds.size === documents.length && documents.length > 0}
              onChange={toggleSelectAll}
              className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            <span className="text-sm text-gray-500">
              {selectedIds.size > 0 ? `已选 ${selectedIds.size} 项` : '全选'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {documents.map((doc) => (
              <DocumentCard
                key={doc.id}
                document={doc}
                selected={selectedIds.has(doc.id)}
                onToggleSelect={() => toggleSelect(doc.id)}
                onPreview={() => setPreviewDoc(doc)}
                onDelete={() => confirmDelete(doc.id)}
              />
            ))}
          </div>
        </>
      ) : (
        /* ====== 表格视图 ====== */
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="px-4 py-3 text-left">
                    <input
                      type="checkbox"
                      checked={selectedIds.size === documents.length && documents.length > 0}
                      onChange={toggleSelectAll}
                      className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                  </th>
                  <th className="px-4 py-3 text-left font-medium text-gray-500">文件名</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-500">客户</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-500">大小</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-500">上传时间</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-500">操作</th>
                </tr>
              </thead>
              <tbody>
                {documents.map((doc) => (
                  <tr key={doc.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.has(doc.id)}
                        onChange={() => toggleSelect(doc.id)}
                        className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                    </td>
                    <td
                      className="px-4 py-3 max-w-[250px] truncate cursor-pointer text-blue-600 hover:text-blue-800"
                      onClick={() => setPreviewDoc(doc)}
                      title={doc.originalName}
                    >
                      {doc.originalName}
                    </td>
                    <td className="px-4 py-3 text-gray-600">{doc.customerName || '-'}</td>
                    <td className="px-4 py-3 text-gray-600">{doc.fileSizeFormatted}</td>
                    <td className="px-4 py-3 text-gray-500">
                      {new Date(doc.uploadTime).toLocaleString('zh-CN')}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => confirmDelete(doc.id)}
                        className="text-gray-400 hover:text-red-600 p-1"
                        title="删除"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ====== 分页 ====== */}
      <Pagination
        page={pagination.page}
        totalPages={pagination.totalPages}
        onPageChange={handlePageChange}
      />

      {/* 底部统计 */}
      {documents.length > 0 && (
        <p className="text-xs text-gray-400 text-center mt-2">
          共 {pagination.total} 个文档
        </p>
      )}

      {/* ====== 弹窗 ====== */}
      <UploadModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onSuccess={() => loadDocuments(1)}
      />

      <PDFPreviewModal
        document={previewDoc}
        open={!!previewDoc}
        onClose={() => setPreviewDoc(null)}
      />

      <ConfirmDialog
        open={deleteConfirm.open}
        title="删除文档"
        message={
          deleteConfirm.isBatch
            ? `确定要删除选中的 ${deleteConfirm.ids.length} 个文档吗？此操作不可撤销。`
            : '确定要删除该文档吗？此操作不可撤销。'
        }
        confirmText="确认删除"
        onConfirm={handleDelete}
        onCancel={() => setDeleteConfirm({ open: false, ids: [], isBatch: false })}
        loading={deleting}
      />
    </div>
  );
}
