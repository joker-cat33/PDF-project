import { NavLink } from 'react-router-dom';
import { LayoutDashboard, FileText, Users, Menu, X } from 'lucide-react';
import { useState } from 'react';

/**
 * 左侧导航栏
 * 支持移动端折叠展开
 */
const navItems = [
  { to: '/', label: '仪表盘', icon: LayoutDashboard, end: true },
  { to: '/documents', label: '文档管理', icon: FileText },
  { to: '/customers', label: '客户管理', icon: Users },
];

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(true);

  return (
    <>
      {/* 移动端菜单按钮 */}
      <button
        className="lg:hidden fixed top-4 left-4 z-50 p-2 rounded-lg bg-white shadow-md"
        onClick={() => setCollapsed(!collapsed)}
      >
        {collapsed ? <Menu size={20} /> : <X size={20} />}
      </button>

      {/* 侧边栏 */}
      <aside
        className={`
          fixed lg:static inset-y-0 left-0 z-40 w-60 bg-white border-r border-gray-200
          transform transition-transform duration-200 ease-in-out
          ${collapsed ? '-translate-x-full lg:translate-x-0' : 'translate-x-0'}
        `}
      >
        {/* Logo 区域 */}
        <div className="flex items-center gap-2 h-16 px-6 border-b border-gray-200">
          <FileText className="text-blue-600" size={28} />
          <div>
            <h1 className="text-sm font-bold text-gray-900">PDF 文档管理</h1>
            <p className="text-xs text-gray-500">客户文档系统</p>
          </div>
        </div>

        {/* 导航菜单 */}
        <nav className="p-4 space-y-1">
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setCollapsed(true)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors
                ${isActive
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                }`
              }
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* 底部信息 */}
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-200">
          <p className="text-xs text-gray-400 text-center">v1.0.0</p>
        </div>
      </aside>

      {/* 移动端遮罩层 */}
      {!collapsed && (
        <div
          className="lg:hidden fixed inset-0 z-30 bg-black/30"
          onClick={() => setCollapsed(true)}
        />
      )}
    </>
  );
}
