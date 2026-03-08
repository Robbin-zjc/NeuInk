'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useApp } from '@/contexts/AppContext';
import { PATH_TO_PAGE_TYPE } from '@/types/pages';

/**
 * 用于管理标签页加载状态的 Hook
 * 当页面组件加载完成后，自动清除对应标签页的加载状态
 */
export const useTabLoading = () => {
  const pathname = usePathname();
  const { clearTabLoading, getActiveTab } = useApp();

  useEffect(() => {
    // 获取当前路径对应的页面类型
    const pageType = PATH_TO_PAGE_TYPE[pathname];

    if (pageType) {
      // 延迟清除加载状态，确保页面内容已经渲染完成
      const timer = setTimeout(() => {
        clearTabLoading(pageType);
      }, 300); // 300ms 延迟，给页面渲染留出时间

      return () => clearTimeout(timer);
    } else {
      // 处理动态路由（如论文详情页）
      const activeTab = getActiveTab();
      if (activeTab) {
        const timer = setTimeout(() => {
          clearTabLoading(activeTab);
        }, 300);

        return () => clearTimeout(timer);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]); // ✅ 只依赖 pathname，clearTabLoading 和 getActiveTab 是稳定的
};

/**
 * 手动设置标签页加载状态的 Hook
 * 用于在页面组件中手动控制加载状态
 */
export const useManualTabLoading = (tabId?: string) => {
  const { setTabLoading, clearTabLoading } = useApp();
  const pathname = usePathname();

  // 如果没有提供 tabId，则使用当前路径对应的标签页
  const currentTabId = tabId || (() => {
    const pageType = PATH_TO_PAGE_TYPE[pathname];
    return pageType || pathname;
  })();

  return {
    setLoading: () => setTabLoading(currentTabId),
    clearLoading: () => clearTabLoading(currentTabId),
  };
};