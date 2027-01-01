import { useState, useEffect, useRef } from 'react';
import { X, Upload, FileText, CheckCircle, AlertCircle, Loader } from 'lucide-react';
import { uploadDocuments, getAllCustomers } from '../services/api';

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB

/**
 * PDF 上传弹窗
 * 支持拖拽上传和文件选择，显示上传进度
 */
export default function UploadModal({ open, onClose, onSuccess }) {
  const [files, setFiles] = useState([]);           // 待上传文件列表
  const [customerId, setCustomerId] = useState('');  // 关联客户
  const [customers, setCustomers] = useState([]);     // 客户下拉列表
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef(null);

  // 加载客户列表
  useEffect(() => {
    if (open) {
      getAllCustomers()
        .then(setCustomers)
        .catch(() => setError('加载客户列表失败'));
      // 重置状态
      setFiles([]);
      setError('');
      setProgress(0);
    }
  }, [open]);

  // 验证并添加文件
  function addFiles(newFiles) {
    const valid = [];
    for (const file of newFiles) {
      // 类型校验：MIME 类型 + 扩展名兜底（Windows 上部分 PDF 的 MIME 可能为空）
      const isPdfMime = file.type === 'application/pdf';
      const isPdfExt = file.name.toLowerCase().endsWith('.pdf');
      if (!isPdfMime && !isPdfExt) {
        setError(`"${file.name}" 不是 PDF 文件`);
        continue;
      }
      if (!isPdfMime) {
        // MIME 类型不匹配但扩展名是 .pdf，静默放行（Windows 常见场景）
      }
      // 大小校验
      if (file.size > MAX_FILE_SIZE) {
        setError(`"${file.name}" 超过 50MB 大小限制`);
        continue;
      }
      // 去重
      if (files.some((f) => f.name === file.name && f.size === file.size)) {
        continue;
      }
      valid.push(file);
    }
    setFiles((prev) => [...prev, ...valid]);
    if (valid.length > 0) setError('');
  }

  // 处理文件选择
  function handleFileChange(e) {
    addFiles(Array.from(e.target.files));
    e.target.value = '';
  }

  // 拖拽处理
  function handleDrag(e) {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }

  function handleDrop(e) {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    addFiles(Array.from(e.dataTransfer.files));
  }

  // 移除文件
  function removeFile(index) {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  }

  // 执行上传
  async function handleUpload() {
    if (files.length === 0) {
      setError('请选择要上传的 PDF 文件');
      return;
    }
    try {
      setUploading(true);
      setError('');
      setProgress(0);

      const formData = new FormData();
      if (customerId) formData.append('customer_id', customerId);
      files.forEach((file) => formData.append('files', file));

      await uploadDocuments(formData, setProgress);
      onSuccess?.();
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* 遮罩 */}
      <div className="fixed inset-0 bg-black/40" onClick={onClose} />

      {/* 弹窗 */}
      <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[85vh] flex flex-col">
        {/* 头部 */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">上传 PDF 文档</h3>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-gray-100">
            <X size={20} className="text-gray-400" />
          </button>
        </div>

        {/* 内容 */}
        <div className="p-6 overflow-auto">
          {/* 客户选择 */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">关联客户（可选）</label>
            <select
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            >
              <option value="">不关联客户</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          {/* 拖拽上传区域 */}
          <div
            className={`upload-dropzone ${dragActive ? 'active' : ''}`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={40} className="mx-auto mb-3 text-gray-400" />
            <p className="text-sm text-gray-600 mb-1">拖拽 PDF 文件到此处</p>
            <p className="text-xs text-gray-400">或点击选择文件（单文件最大 50MB）</p>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf"
              multiple
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          {/* 已选文件列表 */}
          {files.length > 0 && (
            <div className="mt-4 space-y-2 max-h-48 overflow-auto">
              {files.map((file, index) => (
                <div key={index} className="flex items-center gap-3 px-3 py-2 bg-gray-50 rounded-lg">
                  <FileText size={18} className="text-red-500 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-900 truncate">{file.name}</p>
                    <p className="text-xs text-gray-500">
                      {(file.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                  <button
                    onClick={() => removeFile(index)}
                    className="text-gray-400 hover:text-red-500"
                  >
                    <X size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* 上传进度条 */}
          {uploading && (
            <div className="mt-4">
              <div className="flex items-center justify-between text-sm mb-1">
                <span className="text-gray-600">上传中...</span>
                <span className="text-gray-500">{progress}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {/* 错误提示 */}
          {error && (
            <div className="mt-3 flex items-center gap-2 text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">
              <AlertCircle size={16} />
              {error}
            </div>
          )}
        </div>

        {/* 底部按钮 */}
        <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-200">
          <button
            onClick={onClose}
            disabled={uploading}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 disabled:opacity-50"
          >
            取消
          </button>
          <button
            onClick={handleUpload}
            disabled={uploading || files.length === 0}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
          >
            {uploading ? (
              <>
                <Loader size={16} className="animate-spin" />
                上传中
              </>
            ) : (
              <>
                <CheckCircle size={16} />
                上传 {files.length} 个文件
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
