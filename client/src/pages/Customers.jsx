import { useState, useEffect, useCallback } from 'react';
import { Search, Plus, Edit2, Trash2, Users, Loader } from 'lucide-react';
import { getCustomers, deleteCustomer } from '../services/api';
import CustomerModal from '../components/CustomerModal';
import ConfirmDialog from '../components/ConfirmDialog';
import Pagination from '../components/Pagination';

/**
 * 客户管理页面
 * 表格展示客户列表，支持搜索、新增、编辑、删除
 */
export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // 搜索
  const [query, setQuery] = useState('');

  // 弹窗
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState({ open: false, customer: null });
  const [deleting, setDeleting] = useState(false);

  const loadCustomers = useCallback(async (page = 1) => {
    try {
      setLoading(true);
      setError('');
      const data = await getCustomers({ page, limit: 20, q: query });
      setCustomers(data.data);
      setPagination(data.pagination);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    loadCustomers(1);
  }, [loadCustomers]);

  // 打开新增弹窗
  function handleAdd() {
    setEditingCustomer(null);
    setModalOpen(true);
  }

  // 打开编辑弹窗
  function handleEdit(customer) {
    setEditingCustomer(customer);
    setModalOpen(true);
  }

  // 打开删除确认
  function handleDeleteClick(customer) {
    setDeleteConfirm({ open: true, customer });
  }

  // 执行删除
  async function handleDelete() {
    if (!deleteConfirm.customer) return;
    try {
      setDeleting(true);
      await deleteCustomer(deleteConfirm.customer.id);
      setDeleteConfirm({ open: false, customer: null });
      loadCustomers(pagination.page);
    } catch (err) {
      setError(err.message);
    } finally {
      setDeleting(false);
    }
  }

  function handlePageChange(page) {
    loadCustomers(page);
  }

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-6">客户管理</h2>

      {/* ====== 工具栏 ====== */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索客户名称、联系人或邮箱..."
            className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm
                       focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
          />
        </div>
        <button
          onClick={handleAdd}
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white text-sm font-medium
                     rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus size={16} />
          新增客户
        </button>
      </div>

      {/* ====== 客户表格 ====== */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <Loader className="animate-spin text-blue-600" size={32} />
        </div>
      ) : error ? (
        <div className="text-center py-16">
          <p className="text-red-500 mb-4">{error}</p>
          <button
            onClick={() => loadCustomers(pagination.page)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
          >
            重试
          </button>
        </div>
      ) : customers.length === 0 ? (
        <div className="text-center py-16">
          <Users size={48} className="mx-auto mb-4 text-gray-300" />
          <p className="text-gray-500 mb-4">暂无客户数据</p>
          <button
            onClick={handleAdd}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
          >
            创建第一个客户
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="px-4 py-3 text-left font-medium text-gray-500">客户名称</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-500">联系人</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-500 hidden md:table-cell">邮箱</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-500 hidden lg:table-cell">电话</th>
                  <th className="px-4 py-3 text-center font-medium text-gray-500">关联文档</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-500">操作</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((customer) => (
                  <tr key={customer.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-900">{customer.name}</td>
                    <td className="px-4 py-3 text-gray-600">{customer.contactPerson || '-'}</td>
                    <td className="px-4 py-3 text-gray-600 hidden md:table-cell">
                      {customer.email ? (
                        <a href={`mailto:${customer.email}`} className="text-blue-600 hover:underline">
                          {customer.email}
                        </a>
                      ) : '-'}
                    </td>
                    <td className="px-4 py-3 text-gray-600 hidden lg:table-cell">
                      {customer.phone || '-'}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700">
                        {customer.documentCount} 个
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1">
                        <button
                          onClick={() => handleEdit(customer)}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                          title="编辑"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          onClick={() => handleDeleteClick(customer)}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                          title="删除"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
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

      {customers.length > 0 && (
        <p className="text-xs text-gray-400 text-center mt-2">
          共 {pagination.total} 个客户
        </p>
      )}

      {/* ====== 弹窗 ====== */}
      <CustomerModal
        open={modalOpen}
        customer={editingCustomer}
        onClose={() => setModalOpen(false)}
        onSuccess={() => loadCustomers(pagination.page)}
      />

      <ConfirmDialog
        open={deleteConfirm.open}
        title="删除客户"
        message={`确定要删除客户「${deleteConfirm.customer?.name}」吗？关联的文档将解除关联但不会被删除。`}
        confirmText="确认删除"
        onConfirm={handleDelete}
        onCancel={() => setDeleteConfirm({ open: false, customer: null })}
        loading={deleting}
      />
    </div>
  );
}
