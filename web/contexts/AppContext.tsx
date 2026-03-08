'use client';

import * as React from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { getStrictContext } from '../lib/get-strict-context';
import { PageType, PageConfig, PAGE_CONFIGS, PATH_TO_PAGE_TYPE } from '@/types/pages';

// 标签页信息
export interface TabInfo {
  id: PageType | string; // 支持动态路由的复合ID
  title: string;
  isClosable: boolean;
  path: string;
  isLoading?: boolean; // 是否正在加载
}

// 应用状态类型（现在不再保存 activeTab）
export interface AppState {
  tabs: TabInfo[];
  registeredPages: Record<PageType, PageConfig>;
  loadingTabs: Set<string>; // 正在加载的标签页ID集合
}

// 上下文类型
export interface AppContextType extends AppState {
  openTab: (pageType: PageType, dynamicPath?: string) => void;
  closeTab: (pageType: PageType | string) => void;
  registerPage: (config: PageConfig) => void;
  getActiveTab: () => PageType | string | null;   // 🔥 由 URL 自动推导
  // 加载状态管理
  setTabLoading: (tabId: PageType | string) => void;
  clearTabLoading: (tabId: PageType | string) => void;
}

const [AppProviderBase, useAppContext] =
  getStrictContext<AppContextType>('AppContext');

// 内部 AppProvider，不包含主题功能
const AppProviderInternal: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const pathname = usePathname();
  const router = useRouter();

  // 初始化标签页状态的函数
  const initializeTabs = React.useCallback((currentPath: string): AppState => {
    const tabs: TabInfo[] = [
      {
        id: PageType.HOME,
        title: '首页',
        isClosable: false,
        path: '/',
      },
    ];

    // 根据当前路径添加对应的标签页
    let pageType: PageType | null = null;
    let dynamicPath: string | undefined;

    // 首先检查精确匹配
    if (PATH_TO_PAGE_TYPE[currentPath]) {
      pageType = PATH_TO_PAGE_TYPE[currentPath];
    } else {
      // 检查动态路由匹配
      for (const [type, config] of Object.entries(PAGE_CONFIGS)) {
        if (config.path.includes('[')) {
          // 例如：/public-papers/[id] 匹配 /public-papers/123
          const pattern = config.path.replace(/\[.*?\]/, '([^/]+)');
          const regex = new RegExp(`^${pattern}$`);
          const match = currentPath.match(regex);
          
          if (match) {
            pageType = type as PageType;
            dynamicPath = match[1]; // 获取动态参数
            break;
          }
        }
      }
    }

    if (pageType && pageType !== PageType.HOME) {
      const config = PAGE_CONFIGS[pageType];
      if (config) {
        let title = config.title;
        let path = currentPath;
        let tabId: PageType | string = pageType;
        
        // 处理论文详情页面的特殊标题和ID
        if (pageType === PageType.PUBLIC_PAPER_DETAIL && dynamicPath) {
          title = `公共论文: ${dynamicPath}`;
          tabId = `${pageType}-${dynamicPath}`;
        } else if (pageType === PageType.USER_PAPER_DETAIL && dynamicPath) {
          title = `个人论文: ${dynamicPath}`;
          tabId = `${pageType}-${dynamicPath}`;
        } else if (pageType === PageType.PUBLIC_PAPER_PARSE_REVIEW && dynamicPath) {
          title = `解析审核: ${dynamicPath}`;
          tabId = `${pageType}-${dynamicPath}`;
        } else if (pageType === PageType.USER_PAPER_PARSE_REVIEW && dynamicPath) {
          title = `解析审核: ${dynamicPath}`;
          tabId = `${pageType}-${dynamicPath}`;
        }
        
        tabs.push({
          id: tabId,
          title,
          isClosable: true,
          path,
        });
      }
    }

    return {
      tabs,
      registeredPages: {} as Record<PageType, PageConfig>,
      loadingTabs: new Set<string>(),
    };
  }, []);

  const [state, setState] = React.useState<AppState>(() => initializeTabs(pathname));
  const [pendingNavigation, setPendingNavigation] = React.useState<string | null>(null);

  /** ---------------------------
   * 🔥 URL → activeTab（自动推导）
   * --------------------------- */
  // ✅ 使用 ref 访问最新的 state，避免依赖 state.tabs 导致引用变化
  const stateRef = React.useRef(state);
  stateRef.current = state;

  const getActiveTab = React.useCallback(() => {
    const active = stateRef.current.tabs.find((t) => t.path === pathname);
    return active ? active.id : null;
  }, [pathname]);

  // 🔥 处理待处理的导航（在 effect 中执行）
  React.useEffect(() => {
    if (pendingNavigation) {
      router.push(pendingNavigation);
      setPendingNavigation(null);
    }
  }, [pendingNavigation, router]);

  /** ---------------------------
   * 打开标签页
   * --------------------------- */
  const openTab = React.useCallback(
    (pageType: PageType, dynamicPath?: string) => {
      setState((prev) => {
        // 对于动态路由，使用完整的路径作为ID的一部分
        // 如果包含查询参数，需要从路径中分离出来作为ID
        let pathId = dynamicPath;
        let queryString = '';

        if (dynamicPath && dynamicPath.includes('?')) {
          const [pathPart, queryPart] = dynamicPath.split('?');
          pathId = pathPart;
          queryString = `?${queryPart}`;
        }

        const tabId = dynamicPath ? `${pageType}-${pathId}` : pageType;
        const exists = prev.tabs.find((t) => t.id === tabId);

        // 处理动态路由路径
        let finalPath = '';
        let finalTitle = '';

        if (pageType === PageType.PUBLIC_PAPER_DETAIL && dynamicPath) {
          finalPath = `/public-papers/${pathId}${queryString}`;
          finalTitle = `公共论文: ${pathId}`;
        } else if (pageType === PageType.USER_PAPER_DETAIL && dynamicPath) {
          finalPath = `/my-papers/${pathId}${queryString}`;
          finalTitle = `个人论文: ${pathId}`;
        } else if (pageType === PageType.PUBLIC_PAPER_PARSE_REVIEW && dynamicPath) {
          finalPath = `/public-papers/${pathId}/parse-review${queryString}`;
          finalTitle = `解析审核: ${pathId}`;
        } else if (pageType === PageType.USER_PAPER_PARSE_REVIEW && dynamicPath) {
          finalPath = `/my-papers/${pathId}/parse-review${queryString}`;
          finalTitle = `解析审核: ${pathId}`;
        } else if (pageType === PageType.PUBLIC_PAPER_DETAIL) {
          // 处理论文详情页面的通用情况
          finalPath = '/public-papers/[id]';
          finalTitle = '公共论文详情';
        } else if (pageType === PageType.USER_PAPER_DETAIL) {
          // 处理论文详情页面的通用情况
          finalPath = '/my-papers/[id]';
          finalTitle = '个人论文详情';
        } else if (pageType === PageType.PUBLIC_PAPER_PARSE_REVIEW) {
          // 处理论文解析审核页面的通用情况
          finalPath = '/public-papers/[id]/parse-review';
          finalTitle = '公共论文解析审核';
        } else if (pageType === PageType.USER_PAPER_PARSE_REVIEW) {
          // 处理论文解析审核页面的通用情况
          finalPath = '/my-papers/[id]/parse-review';
          finalTitle = '个人论文解析审核';
        } else {
          const cfg = prev.registeredPages[pageType];
          if (!cfg) return prev;
          finalPath = cfg.path;
          finalTitle = cfg.title;
        }

        // 如果标签页已存在，检查是否需要导航
        if (exists) {
          // 如果当前路径不是目标路径，则标记待导航
          if (pathname !== finalPath) {
            setPendingNavigation(finalPath);
          }
          return prev;
        }

        // 检查是否正在加载这个标签页
        const isLoading = prev.loadingTabs.has(tabId);

        const newState = {
          ...prev,
          tabs: [
            ...prev.tabs,
            {
              id: tabId as PageType,
              title: finalTitle,
              isClosable: pageType !== PageType.HOME,
              path: finalPath,
              isLoading, // 保持加载状态
            },
          ],
        };

        // 标记待导航（在 effect 中执行）
        setPendingNavigation(finalPath);

        return newState;
      });
    },
    [pathname]
  );

  /** ---------------------------
   * 设置标签页加载状态
   * --------------------------- */
  const setTabLoading = React.useCallback(
    (tabId: PageType | string) => {
      setState((prev) => {
        // ✅ 如果该 tab 已经在加载中，直接返回原状态，避免不必要的更新
        if (prev.loadingTabs.has(tabId)) {
          return prev;
        }

        // 更新 loadingTabs 集合
        const newLoadingTabs = new Set(prev.loadingTabs).add(tabId);

        // 更新对应标签页的 isLoading 状态
        const newTabs = prev.tabs.map((tab) =>
          tab.id === tabId ? { ...tab, isLoading: true } : tab
        );

        return {
          ...prev,
          tabs: newTabs,
          loadingTabs: newLoadingTabs,
        };
      });
    },
    []
  );

  /** ---------------------------
   * 清除标签页加载状态
   * --------------------------- */
  const clearTabLoading = React.useCallback(
    (tabId: PageType | string) => {
      setState((prev) => {
        // ✅ 如果该 tab 本来就不在加载中，直接返回原状态，避免不必要的更新
        if (!prev.loadingTabs.has(tabId)) {
          return prev;
        }

        // 更新 loadingTabs 集合
        const newLoadingTabs = new Set(prev.loadingTabs);
        newLoadingTabs.delete(tabId);

        // 更新对应标签页的 isLoading 状态
        const newTabs = prev.tabs.map((tab) =>
          tab.id === tabId ? { ...tab, isLoading: false } : tab
        );

        return {
          ...prev,
          tabs: newTabs,
          loadingTabs: newLoadingTabs,
        };
      });
    },
    []
  );

  /** ---------------------------
   * 关闭标签页（自动找下一个）
   * --------------------------- */
  const closeTab = React.useCallback(
    (pageType: PageType | string) => {
      setState((prev) => {
        const tab = prev.tabs.find((t) => t.id === pageType);
        if (!tab || !tab.isClosable) return prev;

        const newTabs = prev.tabs.filter((t) => t.id !== pageType);

        return {
          ...prev,
          tabs: newTabs,
        };
      });
    },
    []
  );

  /** ---------------------------
   * 注册页面
   * --------------------------- */
  const registerPage = React.useCallback((config: PageConfig) => {
    setState((prev) => ({
      ...prev,
      registeredPages: {
        ...prev.registeredPages,
        [config.id]: config,
      },
    }));
  }, []);

  // 🔥 Track current pathname to prevent stale closures
  const pathnameRef = React.useRef(pathname);
  pathnameRef.current = pathname;

  // 监听路径变化，确保标签页状态同步
  React.useEffect(() => {
    // ✅ Only add a new tab if:
    // 1. The pathname changed (verified by comparison)
    // 2. There's no existing tab with that path
    // 3. We're not already on the home page (which is always present)

    setState(prevState => {
      const existingTab = prevState.tabs.find(tab => tab.path === pathname);

      if (!existingTab && pathname !== '/') {
        // 如果没有对应的标签页，需要添加
        const newState = initializeTabs(pathname);
        return {
          ...prevState,
          tabs: newState.tabs,
        };
      }

      return prevState;
    });
  }, [pathname, initializeTabs]);

  // 监听解析审核页面完成事件，自动关闭标签页
  React.useEffect(() => {
    const handleCloseParseReviewTab = (event: CustomEvent) => {
      const { tabId, targetPath } = event.detail;
      
      // 延迟执行关闭操作，确保页面已经跳转
      setTimeout(() => {
        setState(prevState => {
          const tabExists = prevState.tabs.find(t => t.id === tabId);
          if (!tabExists) return prevState;
          
          // 关闭解析审核标签页
          const newTabs = prevState.tabs.filter(t => t.id !== tabId);
          
          return {
            ...prevState,
            tabs: newTabs,
          };
        });
      }, 200);
    };

    // 添加事件监听器
    window.addEventListener('closeParseReviewTab', handleCloseParseReviewTab as EventListener);
    
    // 清理函数
    return () => {
      window.removeEventListener('closeParseReviewTab', handleCloseParseReviewTab as EventListener);
    };
  }, []);

  const contextValue: AppContextType = {
    ...state,
    openTab,
    closeTab,
    registerPage,
    getActiveTab,
    setTabLoading,
    clearTabLoading,
  };

  return <AppProviderBase value={contextValue}>{children}</AppProviderBase>;
};

// 简化的 AppProvider，不包含主题功能
export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return <AppProviderInternal>{children}</AppProviderInternal>;
};

// 获取应用上下文
export const useApp = useAppContext;

// 为了向后兼容，保留 useFullAppContext
export const useFullAppContext = useApp;

export { PageType };
