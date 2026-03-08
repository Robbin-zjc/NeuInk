'use client';

import { useEffect } from 'react';
import { initializeApiClient } from '@/config/api';
import { useApp } from '@/contexts/AppContext';
import { PAGE_CONFIGS, PageType } from '@/types/pages';

interface AppInitializerProps {
  children: React.ReactNode;
}

export function AppInitializer({ children }: AppInitializerProps) {
  useEffect(() => {
    initializeApiClient();
  }, []);

  return <>{children}</>;
}

// 页面注册器组件，需要在 AppProvider 内部使用
export function PageRegistrar() {
  const { registerPage } = useApp();

  useEffect(() => {
    // 注册所有页面配置
    Object.values(PAGE_CONFIGS).forEach(config => {
      registerPage(config);
    });
  }, [registerPage]);

  return null;
}

// 页面注册的 hook，可以在 AppProvider 内部使用
export function usePageRegistration() {
  const { registerPage } = useApp();

  useEffect(() => {
    // 注册所有页面配置
    Object.values(PAGE_CONFIGS).forEach(config => {
      registerPage(config);
    });
  }, [registerPage]);
}