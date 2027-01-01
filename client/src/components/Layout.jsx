import Sidebar from './Sidebar';

/**
 * 主布局组件
 * 左侧固定导航栏 + 右侧内容区域
 * 响应式：移动端导航自动隐藏
 */
export default function Layout({ children }) {
  return (
    <div className="flex min-h-screen">
      {/* 左侧导航 */}
      <Sidebar />

      {/* 右侧内容区 */}
      <main className="flex-1 lg:ml-0 overflow-auto">
        <div className="p-4 lg:p-8 pt-16 lg:pt-8 max-w-7xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
