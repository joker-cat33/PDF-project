import { useState, useEffect, useCallback } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import { X, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Download, Loader } from 'lucide-react';
import { getDocumentFileUrl } from '../services/api';

// 配置 PDF.js worker（使用 CDN）
pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.mjs`;

/**
 * PDF 在线预览弹窗
 * 全屏覆盖，支持分页浏览、页码跳转、缩放和下载
 */
export default function PDFPreviewModal({ document: doc, open, onClose }) {
  const [numPages, setNumPages] = useState(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [scale, setScale] = useState(1.2);
  const [loading, setLoading] = useState(true);

  // 键盘翻页
  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e) {
      if (e.key === 'ArrowLeft') setPageNumber((p) => Math.max(1, p - 1));
      if (e.key === 'ArrowRight') setPageNumber((p) => Math.min(numPages || p, p + 1));
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, numPages, onClose]);

  // 切换文档时重置状态
  useEffect(() => {
    setPageNumber(1);
    setNumPages(null);
    setLoading(true);
  }, [doc?.id]);

  const fileUrl = doc ? getDocumentFileUrl(doc.id) : null;

  function onDocumentLoadSuccess({ numPages }) {
    setNumPages(numPages);
    setLoading(false);
  }

  function onDocumentLoadError(error) {
    console.error('PDF 加载失败:', error);
    setLoading(false);
  }

  function changePage(delta) {
    setPageNumber((prev) => Math.max(1, Math.min(numPages, prev + delta)));
  }

  // 页码输入框回车跳转
  const handlePageInput = useCallback((e) => {
    if (e.key === 'Enter') {
      const val = parseInt(e.target.value);
      if (val >= 1 && val <= numPages) setPageNumber(val);
      else e.target.value = pageNumber;
    }
  }, [numPages, pageNumber]);

  if (!open || !doc) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-gray-900/95">
      {/* 顶部工具栏 */}
      <div className="flex items-center justify-between px-4 py-3 bg-gray-800 text-white">
        {/* 左侧：文件名 */}
        <div className="flex items-center gap-3 min-w-0">
          <h2 className="text-sm font-medium truncate max-w-[300px]">{doc.originalName}</h2>
        </div>

        {/* 中间：翻页控制 */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => changePage(-1)}
            disabled={pageNumber <= 1}
            className="p-1.5 rounded hover:bg-gray-700 disabled:opacity-30 transition-colors"
          >
            <ChevronLeft size={18} />
          </button>

          <div className="flex items-center gap-1 text-sm">
            <input
              type="number"
              defaultValue={pageNumber}
              key={pageNumber}
              onKeyDown={handlePageInput}
              className="w-14 px-2 py-1 rounded bg-gray-700 text-center text-white text-sm border-none outline-none focus:ring-2 focus:ring-blue-500"
              min={1}
              max={numPages}
            />
            <span className="text-gray-400">/ {numPages || '?'}</span>
          </div>

          <button
            onClick={() => changePage(1)}
            disabled={pageNumber >= numPages}
            className="p-1.5 rounded hover:bg-gray-700 disabled:opacity-30 transition-colors"
          >
            <ChevronRight size={18} />
          </button>
        </div>

        {/* 右侧：缩放、下载、关闭 */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => setScale((s) => Math.max(0.5, s - 0.2))}
            className="p-1.5 rounded hover:bg-gray-700 transition-colors"
            title="缩小"
          >
            <ZoomOut size={18} />
          </button>
          <span className="text-xs text-gray-400 w-12 text-center">{Math.round(scale * 100)}%</span>
          <button
            onClick={() => setScale((s) => Math.min(3, s + 0.2))}
            className="p-1.5 rounded hover:bg-gray-700 transition-colors"
            title="放大"
          >
            <ZoomIn size={18} />
          </button>

          <div className="w-px h-6 bg-gray-600 mx-2" />

          <a
            href={fileUrl}
            download={doc.originalName}
            className="p-1.5 rounded hover:bg-gray-700 transition-colors"
            title="下载"
          >
            <Download size={18} />
          </a>
          <button
            onClick={onClose}
            className="p-1.5 rounded hover:bg-gray-700 transition-colors"
            title="关闭"
          >
            <X size={20} />
          </button>
        </div>
      </div>

      {/* PDF 预览区域 */}
      <div className="flex-1 overflow-auto flex justify-center py-4 bg-gray-200/50">
        {loading && (
          <div className="flex items-center gap-2 text-gray-500 self-center">
            <Loader className="animate-spin" size={20} />
            <span>加载中...</span>
          </div>
        )}

        <Document
          file={fileUrl}
          onLoadSuccess={onDocumentLoadSuccess}
          onLoadError={onDocumentLoadError}
          loading={null}
          className="flex flex-col items-center"
        >
          <Page
            pageNumber={pageNumber}
            scale={scale}
            className="pdf-preview-page"
            renderTextLayer={false}
            renderAnnotationLayer={false}
          />
        </Document>
      </div>
    </div>
  );
}
