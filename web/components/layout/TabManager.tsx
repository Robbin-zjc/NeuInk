'use client';

import React from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useApp, PageType } from '@/contexts/AppContext';
import { XIcon, Loader2Icon } from 'lucide-react';
import { cn } from '@/lib/utils';

const TabManager: React.FC = () => {
  const router = useRouter();
  const pathname = usePathname();
  const { tabs, getActiveTab, closeTab, setTabLoading } = useApp();

  const activeTab = getActiveTab() ?? PageType.HOME;

  const handleTabChange = (tabId: string) => {
    const tab = tabs.find((t) => t.id === tabId);
    if (!tab) return;
    if (tab.path !== pathname) {
      setTabLoading(tabId);
      router.push(tab.path);
    }
  };

  const handleCloseTab = (e: React.MouseEvent | React.KeyboardEvent, pageType: PageType | string) => {
    e.stopPropagation();

    const index = tabs.findIndex((t) => t.id === pageType);
    if (index === -1) return;

    const closingTab = tabs[index];
    const isClosingActive = closingTab.path === pathname;

    let targetPath: string | null = null;

    if (isClosingActive) {
      const leftTab = tabs[index - 1];
      const rightTab = tabs[index + 1];
      const targetTab = leftTab ?? rightTab;
      targetPath = targetTab?.path ?? null;
    }

    if (isClosingActive && targetPath && targetPath !== pathname) {
      router.push(targetPath);
    }

    closeTab(pageType);
  };

  if (tabs.length === 0) return null;

  return (
    <Tabs value={activeTab} onValueChange={handleTabChange}>
      <TabsList
        className={cn(
          'bg-transparent p-0 m-0 h-10',
          'flex items-end gap-2',
          'max-w-full overflow-x-auto overflow-y-hidden scrollbar-none'
        )}
      >
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab;

          return (
            <TabsTrigger
              key={tab.id}
              value={tab.id}
              className={cn(
                'relative group select-none',
                // ✅ 固定宽度：无论 active 与否一致
                'w-44 h-9',
                'px-3 pr-10', // ✅ 右侧按钮空间永远预留，不挡
                'justify-start',

                // 形状：纸质页签（更轻盈）
                'rounded-[10px]',
                'border border-black/15',

                // 纸张 & 温暖色调
                'bg-[#f7f3ea]',
                "bg-[url('https://www.transparenttextures.com/patterns/paper.png')]",
                'shadow-[0_6px_12px_rgba(0,0,0,0.12)]',

                // 过渡
                'transition-all duration-200 ease-out',

                // 非激活：稍暗一点但仍亮
                !isActive &&
                  cn(
                    'opacity-95',
                    'bg-[#f0eadf]',
                    'hover:-translate-y-px',
                    'hover:shadow-[0_10px_18px_rgba(0,0,0,0.16)]'
                  ),

                // 激活：更白 + 轻微压痕
                isActive &&
                  cn(
                    'bg-[#fffaf0]',
                    'translate-y-px',
                    'shadow-[0_10px_18px_rgba(0,0,0,0.14)]',
                    'ring-1 ring-black/10'
                  ),

                // 避免 shadcn 默认 active 干扰
                'data-[state=active]:bg-transparent'
              )}
            >
              {/* 左侧色标（像文件夹标签） */}
              <span
                className={cn(
                  'absolute left-0 top-0 bottom-0 w-1.5 rounded-l-[10px]',
                  isActive ? 'bg-[#d4af37]' : 'bg-[#9aa3ad]',
                  'opacity-80'
                )}
              />

              {/* ✅ Active 标记移到左侧：不和关闭按钮冲突 */}
              {isActive && (
                <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2">
                  <span className="block w-3.5 h-3.5 rounded-full bg-[#7a1f1c] border border-black/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_3px_8px_rgba(0,0,0,0.14)] opacity-90" />
                  <span className="absolute inset-0 rounded-full opacity-35 bg-[radial-gradient(circle_at_30%_30%,rgba(255,255,255,0.7),transparent_55%)]" />
                </span>
              )}

              {/* 顶部反光：更淡 */}
              <span className="pointer-events-none absolute inset-x-0 top-0 h-4 rounded-[10px] bg-linear-to-b from-white/25 to-transparent opacity-70" />

              {/* 文本：给左侧 seal 留点距离 */}
              <span className={cn('block w-full truncate text-sm font-semibold tracking-wide text-[#2a2a2a]', isActive && 'pl-4')}>
                {tab.title}
              </span>

              {/* 右侧按钮：清晰可见（浅底座 + 深图标） */}
              <span className="absolute right-2 top-1/2 -translate-y-1/2">
                {tab.isLoading ? (
                  <span
                    className={cn(
                      'inline-flex items-center justify-center',
                      'w-6 h-6 rounded-full',
                      'bg-white/80 text-[#2a2a2a]',
                      'border border-black/15',
                      'shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_2px_6px_rgba(0,0,0,0.12)]'
                    )}
                    title="Loading"
                  >
                    <Loader2Icon className="h-3.5 w-3.5 animate-spin" />
                  </span>
                ) : (
                  tab.isClosable && (
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={(e) => handleCloseTab(e, tab.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleCloseTab(e as any, tab.id);
                        }
                      }}
                      className={cn(
                        'w-6 h-6 rounded-full',
                        'inline-flex items-center justify-center',
                        'cursor-pointer',
                        // 修复：非活跃tab的关闭按钮在按钮区域hover时也可见
                        isActive ? 'opacity-85' : 'opacity-60 hover:opacity-90',
                        'transition-opacity',
                        // ✅ 浅色按钮底座：不黑不糊
                        'bg-white/85 text-[#2a2a2a]',
                        'border border-black/15',
                        'shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_2px_6px_rgba(0,0,0,0.12)]',
                        'hover:bg-white',
                        'hover:scale-[1.03] active:scale-[0.97]'
                      )}
                      aria-label="Close tab"
                      title="Close"
                    >
                      <XIcon className="h-3.5 w-3.5" />
                    </div>
                  )
                )}
              </span>

              {/* 右下角微小纸张磨损（很淡） */}
              <span className="pointer-events-none absolute right-0 bottom-0 w-6 h-6 bg-linear-to-tl from-black/5 to-transparent opacity-60" />
            </TabsTrigger>
          );
        })}
      </TabsList>
    </Tabs>
  );
};

export default TabManager;
