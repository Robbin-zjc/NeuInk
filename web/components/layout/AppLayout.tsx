'use client';

import React, { useEffect, useMemo } from 'react';
import { usePathname } from 'next/navigation';
import { SidebarProvider, Sidebar, SidebarInset, SidebarTrigger } from '@/components/ui/sidebar';
import { useApp } from '@/contexts/AppContext';
import { getAllPageConfigs, PATH_TO_PAGE_TYPE } from '@/types/pages';
import { useTabLoading } from '@/hooks/useTabLoading';
import { KeepAliveProvider } from './KeepAlive';
import SidebarNav from './SidebarNav';
import TabManager from './TabManager';
import { cn } from '@/lib/utils';

const AppLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const pathname = usePathname();
  const { registerPage, openTab } = useApp();

  useTabLoading();

  useEffect(() => {
    const pageConfigs = getAllPageConfigs();
    pageConfigs.forEach((config) => {
      registerPage({
        id: config.id,
        title: config.title,
        icon: config.icon,
        path: config.path,
      });
    });
  }, [registerPage]);

  useEffect(() => {
    const pageType = PATH_TO_PAGE_TYPE[pathname];
    if (pageType) {
      openTab(pageType);
    }
  }, [pathname, openTab]);

  const shouldUseKeepAlive = useMemo(() => {
    return pathname?.includes('/parse-review');
  }, [pathname]);

  return (
    <SidebarProvider className="h-screen">
      <Sidebar>
        <SidebarNav />
      </Sidebar>

      <SidebarInset className="flex flex-1 flex-col h-full min-h-0">
        {/* 顶部工具栏：亮色“桌面”拟物 */}
        <div
          className={cn(
            'shrink-0 border-b border-black/10',
            // ✅ 更亮的桌面（羊皮纸/浅木桌 느낌）
            'bg-[#f3efe5]',
            "bg-[url('https://www.transparenttextures.com/patterns/paper-fibers.png')]",
            'shadow-[inset_0_-10px_18px_rgba(0,0,0,0.06)]'
          )}
        >
          {/* 顶部细金属压条（浅色） */}
          <div className="h-2 w-full bg-gradient-to-b from-white via-[#e8e1d3] to-[#d8cfbf] border-b border-black/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]" />

          <div className="flex h-14 items-center px-4 gap-3">
            {/* SidebarTrigger：浅色底座，让按钮清晰 */}
            <div
              className={cn(
                'rounded-lg p-1.5',
                'bg-white/70',
                'border border-black/10',
                'shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_6px_12px_rgba(0,0,0,0.08)]'
              )}
            >
              <SidebarTrigger />
            </div>

            {/* TabManager：在浅桌面上更协调 */}
            <div className="flex-1 min-w-0 flex justify-start">
              <TabManager />
            </div>
          </div>

          {/* 底部轻阴影缝（很淡） */}
          <div className="h-2 w-full bg-gradient-to-b from-black/5 to-transparent" />
        </div>

        <div className="flex-1 min-h-0 overflow-hidden bg-background">
          {shouldUseKeepAlive ? (
            <KeepAliveProvider maxCacheSize={5}>{children}</KeepAliveProvider>
          ) : (
            children
          )}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
};

export default AppLayout;
