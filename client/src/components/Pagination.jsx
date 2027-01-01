import { ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * 通用分页组件
 * @param {number} page - 当前页码（1-based）
 * @param {number} totalPages - 总页数
 * @param {function} onPageChange - 页码变更回调
 */
export default function Pagination({ page, totalPages, onPageChange }) {
  if (totalPages <= 1) return null;

  // 生成页码列表（带省略号）
  const pages = [];
  const maxVisible = 5; // 最多显示 5 个页码

  let start = Math.max(1, page - Math.floor(maxVisible / 2));
  let end = Math.min(totalPages, start + maxVisible - 1);
  if (end - start < maxVisible - 1) {
    start = Math.max(1, end - maxVisible + 1);
  }

  for (let i = start; i <= end; i++) {
    pages.push(i);
  }

  return (
    <div className="flex items-center justify-center gap-1 mt-6">
      {/* 上一页 */}
      <button
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1}
        className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
      >
        <ChevronLeft size={18} />
      </button>

      {/* 首页省略号 */}
      {start > 1 && (
        <>
          <PageButton num={1} current={page} onClick={onPageChange} />
          {start > 2 && <span className="px-2 text-gray-400">...</span>}
        </>
      )}

      {/* 页码列表 */}
      {pages.map((num) => (
        <PageButton key={num} num={num} current={page} onClick={onPageChange} />
      ))}

      {/* 末页省略号 */}
      {end < totalPages && (
        <>
          {end < totalPages - 1 && <span className="px-2 text-gray-400">...</span>}
          <PageButton num={totalPages} current={page} onClick={onPageChange} />
        </>
      )}

      {/* 下一页 */}
      <button
        onClick={() => onPageChange(page + 1)}
        disabled={page >= totalPages}
        className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
      >
        <ChevronRight size={18} />
      </button>
    </div>
  );
}

/** 单个页码按钮 */
function PageButton({ num, current, onClick }) {
  return (
    <button
      onClick={() => onClick(num)}
      className={`w-9 h-9 rounded-lg text-sm font-medium transition-colors
        ${num === current
          ? 'bg-blue-600 text-white shadow-sm'
          : 'text-gray-600 hover:bg-gray-100'
        }`}
    >
      {num}
    </button>
  );
}
