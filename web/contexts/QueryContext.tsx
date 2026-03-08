'use client';

import * as React from 'react';
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { initializeApiClient } from '@/config/api';
import { toast } from 'sonner';

// 初始化 API 客户端
initializeApiClient();

// 创建QueryClient实例
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5分钟
      retry: (failureCount, error: any) => {
        // 对于认证错误，不重试
        if (error?.status === 401) {
          return false;
        }
        // 其他错误最多重试1次
        return failureCount < 1;
      },
    },
    mutations: {
      retry: (failureCount, error: any) => {
        // 对于认证错误，不重试
        if (error?.status === 401) {
          return false;
        }
        // 其他错误最多重试1次
        return failureCount < 1;
      },
    },
  },
});

// Query 提供者组件
export const QueryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
};

// 导出 queryClient 实例，供需要直接访问的场景使用
export { queryClient };