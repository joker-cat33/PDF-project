import { FileText, Trash2, Eye } from 'lucide-react';

/**
 * 文档卡片组件
 * 用于卡片网格视图展示单个 PDF 文档
 */
export default function DocumentCard({ document, selected, onToggleSelect, onPreview, onDelete }) {
  return (
    <div
      className={`group relative bg-white rounded-xl border shadow-sm transition-all hover:shadow-md cursor-pointer
        ${selected ? 'border-blue-500 ring-2 ring-blue-100' : 'border-gray-200'}`}
    >
      {/* 选择框 */}
      <div className="absolute top-3 left-3 z-10" onClick={(e) => e.stopPropagation()}>
        <input
          type="checkbox"
          checked={selected}
          onChange={onToggleSelect}
          className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
        />
      </div>

      {/* 卡片主体：点击打开预览 */}
      <div className="p-5 pt-10" onClick={onPreview}>
        {/* 文件图标 */}
        <div className="flex justify-center mb-3">
          <div className="w-16 h-16 bg-red-50 rounded-xl flex items-center justify-center">
            <FileText size={32} className="text-red-500" />
          </div>
        </div>

        {/* 文件名 */}
        <h3 className="text-sm font-medium text-gray-900 text-center mb-1 truncate px-2"
            title={document.originalName}>
          {document.originalName}
        </h3>

        {/* 元信息 */}
        <div className="mt-3 space-y-1 text-xs text-gray-500">
          <div className="flex justify-between">
            <span>客户</span>
            <span className="text-gray-700 truncate ml-2 max-w-[120px]">
              {document.customerName || '未关联'}
            </span>
          </div>
          <div className="flex justify-between">
            <span>大小</span>
            <span className="text-gray-700">{document.fileSizeFormatted}</span>
          </div>
          <div className="flex justify-between">
            <span>上传时间</span>
            <span className="text-gray-700">
              {new Date(document.uploadTime).toLocaleDateString('zh-CN')}
            </span>
          </div>
        </div>
      </div>

      {/* 底部操作栏 */}
      <div className="border-t border-gray-100 px-3 py-2 flex justify-end gap-1">
        <button
          onClick={(e) => { e.stopPropagation(); onPreview(); }}
          className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
          title="预览"
        >
          <Eye size={16} />
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); onDelete(); }}
          className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
          title="删除"
        >
          <Trash2 size={16} />
        </button>
      </div>
    </div>
  );
}
