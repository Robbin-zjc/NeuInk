'use client';

import React, { createContext, useContext, useState, useRef, ReactNode, useEffect } from 'react';
import { usePathname } from 'next/navigation';

// 缓存项接口
interface CacheItem {
  component: ReactNode;
  key: string;
  timestamp: number;
}

// KeepAlive上下文
interface KeepAliveContextType {
  cache: Map<string, CacheItem>;
  setCache: (key: string, component: ReactNode) => void;
  getCache: (key: string) => ReactNode | null;
  clearCache: (key?: string) => void;
  isCached: (key: string) => boolean;
}

const KeepAliveContext = createContext<KeepAliveContextType | null>(null);

// KeepAlive Provider组件
export const KeepAliveProvider: React.FC<{ children: ReactNode; maxCacheSize?: number }> = ({ 
  children, 
  maxCacheSize = 10 
}) => {
  const [cache, setCacheState] = useState<Map<string, CacheItem>>(new Map());
  const pathname = usePathname();

  // 设置缓存
  const setCache = (key: string, component: ReactNode) => {
    setCacheState(prevCache => {
      const newCache = new Map(prevCache);
      
      // 如果缓存已满，删除最旧的项
      if (newCache.size >= maxCacheSize && !newCache.has(key)) {
        let oldestKey = '';
        let oldestTime = Date.now();
        
        newCache.forEach((item, itemKey) => {
          if (item.timestamp < oldestTime) {
            oldestTime = item.timestamp;
            oldestKey = itemKey;
          }
        });
        
        if (oldestKey) {
          newCache.delete(oldestKey);
        }
      }
      
      newCache.set(key, {
        component,
        key,
        timestamp: Date.now()
      });
      
      return newCache;
    });
  };

  // 获取缓存
  const getCache = (key: string): ReactNode | null => {
    const item = cache.get(key);
    return item ? item.component : null;
  };

  // 清除缓存
  const clearCache = (key?: string) => {
    if (key) {
      setCacheState(prevCache => {
        const newCache = new Map(prevCache);
        newCache.delete(key);
        return newCache;
      });
    } else {
      setCacheState(new Map());
    }
  };

  // 检查是否已缓存
  const isCached = (key: string): boolean => {
    return cache.has(key);
  };

  // 自动清理不在当前路由的缓存项（可选）
  useEffect(() => {
    // 这里可以添加自动清理逻辑，比如清理超过一定时间的缓存
    const cleanup = () => {
      setCacheState(prevCache => {
        const newCache = new Map();
        const now = Date.now();
        const maxAge = 30 * 60 * 1000; // 30分钟

        prevCache.forEach((item, key) => {
          if (now - item.timestamp < maxAge) {
            newCache.set(key, item);
          }
        });

        return newCache;
      });
    };

    // 每5分钟清理一次
    const interval = setInterval(cleanup, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const contextValue: KeepAliveContextType = {
    cache,
    setCache,
    getCache,
    clearCache,
    isCached
  };

  return (
    <KeepAliveContext.Provider value={contextValue}>
      {children}
    </KeepAliveContext.Provider>
  );
};

// Hook to use KeepAlive
export const useKeepAlive = () => {
  const context = useContext(KeepAliveContext);
  if (!context) {
    throw new Error('useKeepAlive must be used within KeepAliveProvider');
  }
  return context;
};

// KeepAlive组件 - 用于包装需要缓存的页面
interface KeepAliveProps {
  cacheKey: string;
  children: ReactNode;
  isActive?: boolean;
}

export const KeepAlive: React.FC<KeepAliveProps> = ({
  cacheKey,
  children,
  isActive = true
}) => {
  const { setCache, getCache, isCached } = useKeepAlive();
  const hasCached = isCached(cacheKey);
  const cachedComponent = getCache(cacheKey);

  // 使用useMemo来稳定children引用
  const stableChildren = React.useMemo(() => children, [cacheKey]);

  // 只在cacheKey变化且没有缓存时设置缓存
  React.useEffect(() => {
    if (isActive && !hasCached) {
      setCache(cacheKey, stableChildren);
    }
  }, [cacheKey, isActive, hasCached, setCache, stableChildren]);

  // 如果当前页面是激活状态且有缓存，则使用缓存
  if (isActive && hasCached && cachedComponent) {
    return <>{cachedComponent}</>;
  }

  return <>{stableChildren}</>;
};

// 高阶组件：为页面添加KeepAlive功能
export const withKeepAlive = <P extends object>(
  Component: React.ComponentType<P>,
  getCacheKey: (props: P) => string
) => {
  const WrappedComponent = (props: P) => {
    const pathname = usePathname();
    const cacheKey = getCacheKey(props);
    const isActive = true; // 可以根据当前路由判断

    return (
      <KeepAlive cacheKey={cacheKey} isActive={isActive}>
        <Component {...props} />
      </KeepAlive>
    );
  };

  WrappedComponent.displayName = `withKeepAlive(${Component.displayName || Component.name})`;
  return WrappedComponent;
};