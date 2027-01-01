import { AlertTriangle } from 'lucide-react';

/**
 * 通用确认对话框
 * @param {boolean} open - 是否显示
 * @param {string} title - 标题
 * @param {string} message - 提示内容
 * @param {string} confirmText - 确认按钮文字
 * @param {function} onConfirm - 确认回调
 * @param {function} onCancel - 取消回调
 * @param {boolean} loading - 确认按钮加载状态
 */
export default function ConfirmDialog({
  open,
  title = '确认操作',
  message = '确定要执行此操作吗？此操作不可撤销。',
  confirmText = '确认删除',
  onConfirm,
  onCancel,
  loading = false,
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* 遮罩层 */}
      <div className="fixed inset-0 bg-black/40" onClick={onCancel} />

      {/* 对话框 */}
      <div className="relative bg-white rounded-xl shadow-xl p-6 w-full max-w-md mx-4 animate-in">
        <div className="flex items-center gap-3 mb-4">
          <div className="flex-shrink-0 w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
            <AlertTriangle size={20} className="text-red-600" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
        </div>

        <p className="text-sm text-gray-600 mb-6">{message}</p>

        <div className="flex justify-end gap-3">
          <button
            onClick={onCancel}
            disabled={loading}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg
                       hover:bg-gray-200 disabled:opacity-50 transition-colors"
          >
            取消
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg
                       hover:bg-red-700 disabled:opacity-50 transition-colors flex items-center gap-2"
          >
            {loading && (
              <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            )}
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
