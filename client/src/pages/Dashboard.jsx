import { useState, useEffect } from 'react';
import { FileText, Users, HardDrive, Upload, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getStats } from '../services/api';

/**
 * 仪表盘页面
 * 展示系统概览统计数据和最近上传记录
 */
export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadStats();
  }, []);

  async function loadStats() {
    try {
      setLoading(true);
      setError('');
      const data = await getStats();
      setStats(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-10 w-10 border-4 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-16">
        <p className="text-red-500 mb-4">{error}</p>
        <button
          onClick={loadStats}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
        >
          重新加载
        </button>
      </div>
    );
  }

  const statCards = [
    { label: '文档总数', value: stats?.totalDocs ?? 0, icon: FileText, color: 'bg-blue-500' },
    { label: '客户总数', value: stats?.totalCustomers ?? 0, icon: Users, color: 'bg-green-500' },
    { label: '存储空间', value: stats?.totalSize ?? '0 B', icon: HardDrive, color: 'bg-purple-500' },
    { label: '本月上传', value: stats?.monthUploads ?? 0, icon: Upload, color: 'bg-orange-500' },
  ];

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-6">仪表盘</h2>

      {/* 统计卡片 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {statCards.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 mb-1">{label}</p>
                <p className="text-2xl font-bold text-gray-900">{value}</p>
              </div>
              <div className={`w-12 h-12 rounded-lg ${color} flex items-center justify-center`}>
                <Icon size={22} className="text-white" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* 最近上传 */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">最近上传</h3>
          <Link
            to="/documents"
            className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700"
          >
            查看全部 <ArrowRight size={14} />
          </Link>
        </div>

        {stats?.recentUploads?.length === 0 ? (
          <p className="text-gray-400 text-center py-8">暂无上传记录</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-left">
                  <th className="pb-3 font-medium text-gray-500">文件名</th>
                  <th className="pb-3 font-medium text-gray-500">客户</th>
                  <th className="pb-3 font-medium text-gray-500">大小</th>
                  <th className="pb-3 font-medium text-gray-500">上传时间</th>
                </tr>
              </thead>
              <tbody>
                {stats?.recentUploads?.map((doc) => (
                  <tr key={doc.id} className="border-b border-gray-50">
                    <td className="py-2.5 pr-4 text-gray-900 max-w-[300px] truncate">
                      {doc.originalName}
                    </td>
                    <td className="py-2.5 pr-4 text-gray-600">{doc.customerName}</td>
                    <td className="py-2.5 pr-4 text-gray-600">
                      {formatSize(doc.fileSize)}
                    </td>
                    <td className="py-2.5 text-gray-500">
                      {new Date(doc.uploadTime).toLocaleString('zh-CN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

/** 简单的文件大小格式化 */
function formatSize(bytes) {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}
