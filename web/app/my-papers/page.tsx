'use client';

import React, { useState, useCallback, useRef, useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { RefreshCw, Plus } from 'lucide-react';
import { useApp, PageType } from '@/contexts/AppContext';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

// 通用组件
import { PaperSearchBar, ViewToggle, type ViewMode } from '@/features/papers/shared/ui';
import { CreatePaperDialog } from '@/features/papers/shared/components/CreatePaperDialog';
import {
  UserPaperCardView,
  UserPaperFilters,
  UserPaperTableView,
  UserPaperStats,
  type UserPaperFiltersState
} from '@/features/papers/user-papers/ui';

// hooks
import {
  useUserPaperListQuery,
  type UseUserPaperListParams,
  useDeleteUserPaperMutation,
  useToggleFavoriteMutation
} from '@/features/papers/user-papers/application/hooks';
import { UserPaper } from '@/features/papers/shared/domain';
import { userPaperApi } from '@/features/papers/user-papers/infrastructure/userPaperApi';
import { UserPaperAccessContextImpl } from '@/features/papers/user-papers/domain/userPaperAccessContext';
import { useAuth } from '@/contexts/AuthContext';

const MyPapersPage: React.FC = () => {
  const { openTab } = useApp();
  const router = useRouter();
  const { user } = useAuth();

  const [viewMode, setViewMode] = useState<ViewMode>('card');
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [checkingProgress, setCheckingProgress] = useState<string | null>(null);
  const [filters, setFilters] = useState<UserPaperFiltersState>({
    startYear: undefined,
    endYear: undefined,
    tags: [],
    readingStatus: undefined,
    priority: undefined,
    isFavorite: undefined
  });
  const [currentPage, setCurrentPage] = useState(1);

  // 防抖/节流
  const checkProgressTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastCheckTimeRef = useRef<number>(0);

  const queryParams: UseUserPaperListParams = {
    query: searchQuery,
    startYear: filters.startYear,
    endYear: filters.endYear,
    tags: filters.tags,
    readingStatus: filters.readingStatus,
    priority: filters.priority,
    isFavorite: filters.isFavorite,
    page: currentPage,
    perPage: 20,
    sortBy: 'created_at',
    sortOrder: 'desc'
  };

  const { data: papersData, isLoading, error } = useUserPaperListQuery(queryParams);

  const deletePaperMutation = useDeleteUserPaperMutation();
  const toggleFavoriteMutation = useToggleFavoriteMutation();

  const queryClient = useQueryClient();

  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query);
    setCurrentPage(1);
  }, []);

  const handleFiltersChange = useCallback((newFilters: UserPaperFiltersState) => {
    setFilters(newFilters);
    setCurrentPage(1);
  }, []);

  const handleViewDetails = useCallback(
    (paper: UserPaper) => {
      openTab(PageType.USER_PAPER_DETAIL, paper.id);
    },
    [openTab]
  );

  const handleToggleFavorite = useCallback(
    (paper: UserPaper) => {
      toggleFavoriteMutation.mutate(paper);
    },
    [toggleFavoriteMutation]
  );

  const handleDelete = useCallback(
    (paper: UserPaper) => {
      if (confirm(`确定要删除论文"${paper.metadata.title}"吗？此操作不可恢复。`)) {
        deletePaperMutation.mutate(paper.id);
      }
    },
    [deletePaperMutation]
  );

  const handlePageChange = useCallback((page: number) => {
    setCurrentPage(page);
  }, []);

  const handleForceRefresh = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['user-papers'] });
  }, [queryClient]);

  const handleCheckParseProgress = useCallback(
    async (paper: UserPaper) => {
      if (!user) return;

      const now = Date.now();
      if (now - lastCheckTimeRef.current < 3000) {
        toast.info('请稍候', { description: '请等待3秒后再次查询' });
        return;
      }

      if (checkingProgress === paper.id) return;

      if (checkProgressTimerRef.current) clearTimeout(checkProgressTimerRef.current);

      checkProgressTimerRef.current = setTimeout(async () => {
        setCheckingProgress(paper.id);
        lastCheckTimeRef.current = Date.now();

        try {
          const accessContext = new UserPaperAccessContextImpl(user);
          const result = await userPaperApi.checkUserPaperParseProgress(accessContext, paper.id);

          const status = result.status;
          const progress = result.progress || 0;
          const message = result.message;

          if (status === 'pending') {
            toast.info('⏳ 等待解析', { description: 'PDF正在等待Mineru处理，请稍后再查询' });
          } else if (status === 'running') {
            const pdfProgress = result.pdf?.mineru_progress;
            const progressText = pdfProgress
              ? `已解析 ${pdfProgress.extracted_pages}/${pdfProgress.total_pages} 页`
              : `进度 ${progress}%`;
            toast.loading('🔄 解析中', { description: progressText });
          } else if (status === 'parse-review') {
            toast.success('✅ 解析完成', {
              description: 'Mineru解析已完成，点击查看详情进入交互页面',
              duration: 5000
            });
          } else if (status === 'completed') {
            toast.success('🎉 全部完成', { description: '论文解析和处理已全部完成' });
          } else if (status === 'failed') {
            toast.error('❌ 解析失败', { description: message || '解析过程中出现错误' });
          } else {
            toast.info('📊 状态更新', { description: message || `当前状态: ${status}` });
          }

          handleForceRefresh();
        } catch (e: any) {
          toast.error('查询失败', { description: e?.message || '查看解析进度失败，请稍后重试' });
        } finally {
          setCheckingProgress(null);
        }
      }, 500);
    },
    [user, checkingProgress, handleForceRefresh]
  );

  const papers = (papersData as any)?.items || [];
  const totalPages = (papersData as any)?.pages || 0;
  const hasPrev = (papersData as any)?.has_prev || false;
  const hasNext = (papersData as any)?.has_next || false;
  const total = (papersData as any)?.total || 0;

  /**
   * ✅ 统计信息：目前接口未写，所以先用静态 mock 占位
   * 后续你写接口后，把这里改成 papersData.stats / 另一个 stats query 即可。
   */
  const stats = useMemo(() => {
    return {
      total: 128,      // mock: 全部论文数（不随筛选变化）
      favorites: 17,   // mock: 收藏数
      finished: 43,    // mock: 已读数
      reading: 9       // mock: 在读数
    };
  }, []);

  return (
    <div className="relative flex h-full min-h-0 flex-col overflow-hidden">
      {/* 桌面背景：更“工作台” */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-gradient-to-br from-[#f6f0e7] via-[#f2efe9] to-[#e8e1d6] dark:from-[#0b0f14] dark:via-[#0b0f14] dark:to-[#0c141a]" />
        <div
          className="absolute inset-0 opacity-[0.07] dark:opacity-[0.10]"
          style={{
            backgroundImage:
              'radial-gradient(circle at 18% 22%, rgba(255,255,255,0.55), transparent 42%), radial-gradient(circle at 78% 18%, rgba(255,255,255,0.35), transparent 46%), radial-gradient(circle at 70% 82%, rgba(255,255,255,0.22), transparent 52%)'
          }}
        />
        <div
          className="absolute inset-0 opacity-[0.06] dark:opacity-[0.10]"
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg, rgba(0,0,0,0.55), rgba(0,0,0,0.55) 1px, transparent 1px, transparent 10px)'
          }}
        />
        <div className="absolute -top-44 -left-44 h-[560px] w-[560px] rounded-full bg-white/35 blur-3xl dark:bg-white/5" />
        <div className="absolute -top-60 -right-44 h-[600px] w-[600px] rounded-full bg-white/25 blur-3xl dark:bg-white/5" />
      </div>

      {/* 顶部命令条：文件夹封面 + 标签 */}
      <div className="relative shrink-0 px-6 pt-6">
        <div className="relative rounded-2xl border bg-white/70 dark:bg-gray-900/55 backdrop-blur shadow-sm overflow-hidden">
          {/* 文件夹“压痕/纸边” */}
          <div className="pointer-events-none absolute inset-0 opacity-70">
            <div className="absolute inset-x-0 top-0 h-[10px] bg-gradient-to-b from-black/10 to-transparent dark:from-white/10" />
            <div className="absolute inset-0" style={{ boxShadow: 'inset 0 1px 0 rgba(255,255,255,.35)' }} />
          </div>

          <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              {/* 文件夹“标签页” */}
              <div className="relative">
                <div className="absolute -top-2 left-3 h-2 w-[70%] rounded-t-lg border border-b-0 bg-white/80 dark:bg-gray-900/70" />
                <div className="relative rounded-xl border bg-gradient-to-b from-white to-[#f6f2ea] dark:from-gray-900 dark:to-gray-800 px-4 py-3 shadow-sm">
                  <div className="text-xs tracking-wide text-gray-500">研究工作台</div>
                  <div className="text-xl font-bold text-gray-900 dark:text-gray-100">个人论文库</div>
                </div>
              </div>

              {/* 说明文字：像贴纸 */}
              <div className="hidden md:block relative">
                <div className="absolute -inset-x-2 -inset-y-1 -z-[1] rotate-[-0.6deg] rounded-lg bg-amber-50/70 dark:bg-white/5" />
                <div className="text-sm text-gray-700 dark:text-gray-300 px-2 py-1">
                  这是你的论文库，只有你自己能看到
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
              {/* 搜索：放大镜条（外壳更像工具） */}
              <div className="relative rounded-xl border bg-white/75 dark:bg-gray-950/30 px-3 py-2 shadow-sm overflow-hidden">
                <div
                  className="pointer-events-none absolute inset-0 opacity-[0.06] dark:opacity-[0.10]"
                  style={{
                    backgroundImage:
                      'repeating-linear-gradient(90deg, rgba(0,0,0,0.35), rgba(0,0,0,0.35) 1px, transparent 1px, transparent 14px)'
                  }}
                />
                <PaperSearchBar onSearch={handleSearch} />
              </div>

              {/* 刷新：机械按钮感 */}
              <Button
                variant="outline"
                onClick={handleForceRefresh}
                className="bg-white/75 dark:bg-gray-950/30 shadow-sm active:translate-y-[1px] active:shadow-none"
                disabled={isLoading}
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
                刷新
              </Button>

              {/* 创建：像“抽出档案袋”的主按钮 */}
              <Button
                onClick={() => setShowCreateDialog(true)}
                className="shadow-sm active:translate-y-[1px] active:shadow-none"
              >
                <Plus className="h-4 w-4 mr-2" />
                创建论文
              </Button>
            </div>
          </div>

          {/* ✅ 改动：Stats 不再依赖 papers.length > 0，永远显示（接口未写先占位） */}
          {!isLoading && (
            <div className="border-t px-4 py-3 bg-gradient-to-b from-white/50 to-transparent dark:from-white/5">
              <UserPaperStats
                total={stats.total}
                favorites={stats.favorites}
                finished={stats.finished}
                reading={stats.reading}
              />
            </div>
          )}
        </div>
      </div>

      {/* 主体 */}
      <div className="relative flex-1 min-h-0 px-6 pb-6 pt-4">
        <div className="grid h-full min-h-0 grid-cols-1 gap-4 lg:grid-cols-[320px_1fr]">
          {/* 左侧：档案抽屉 */}
          <div className="min-h-0">
            <div className="relative flex h-full min-h-0 flex-col rounded-2xl border bg-white/70 dark:bg-gray-900/55 backdrop-blur shadow-sm overflow-hidden">
              {/* 抽屉“木纹/拉手”感 */}
              <div
                className="pointer-events-none absolute inset-0 opacity-[0.07] dark:opacity-[0.10]"
                style={{
                  backgroundImage:
                    'linear-gradient(180deg, rgba(0,0,0,0.08), transparent 26%), repeating-linear-gradient(90deg, rgba(0,0,0,0.20), rgba(0,0,0,0.20) 1px, transparent 1px, transparent 18px)'
                }}
              />
              <div className="relative shrink-0 px-4 py-3 border-b bg-gradient-to-b from-[#f9f6f0]/80 to-white/40 dark:from-gray-800/50 dark:to-transparent">
                <div className="flex items-center justify-between">
                  <div className="font-semibold text-gray-900 dark:text-gray-100">筛选</div>
                  <div className="text-xs text-gray-500">像整理档案一样</div>
                </div>
              </div>

              <div className="relative p-4 flex-1 min-h-0 overflow-y-auto">
                <UserPaperFilters filters={filters} onFiltersChange={handleFiltersChange} />
              </div>

              <div className="relative shrink-0 border-t p-3 flex items-center justify-between bg-white/50 dark:bg-white/5">
                <div className="text-xs text-gray-500">视图</div>
                <ViewToggle viewMode={viewMode} onViewModeChange={setViewMode} />
              </div>
            </div>
          </div>

          {/* 右侧：夹板/清单 */}
          <div className="flex min-h-0 flex-col">
            <div className="relative flex-1 min-h-0 rounded-2xl border bg-white/60 dark:bg-gray-900/40 backdrop-blur shadow-sm overflow-hidden flex flex-col">
              {/* 顶部像夹板的“金属夹” */}
              <div className="pointer-events-none absolute left-1/2 top-0 z-10 h-5 w-44 -translate-x-1/2 rounded-b-2xl border border-t-0 bg-gradient-to-b from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-900 shadow-sm" />
              <div className="pointer-events-none absolute left-1/2 top-2 z-10 h-1.5 w-28 -translate-x-1/2 rounded-full bg-black/10 dark:bg-white/10" />

              <div className="shrink-0 px-4 py-3 border-b bg-white/55 dark:bg-white/5 flex items-center justify-between">
                <div className="text-sm text-gray-700 dark:text-gray-300">
                  当前筛选共 <span className="font-semibold text-gray-900 dark:text-gray-100">{total}</span> 篇
                </div>
                {totalPages > 1 && (
                  <div className="text-xs text-gray-500 font-mono">
                    第 {currentPage} / {totalPages} 页
                  </div>
                )}
              </div>

              <div className="p-4 flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
                {error && (
                  <div className="rounded-xl border bg-white/70 dark:bg-gray-950/30 p-4 text-sm text-red-600">
                    加载失败：{(error as any)?.message || '未知错误'}
                  </div>
                )}

                {!error && isLoading && (
                  <div className="text-sm text-gray-700 dark:text-gray-300">
                    <span className="inline-block rounded-lg border bg-white/70 dark:bg-gray-950/30 px-3 py-2 shadow-sm">
                      正在把文件搬上桌面…
                    </span>
                  </div>
                )}

                {!error && !isLoading && papers.length === 0 && (
                  <div className="text-sm text-gray-700 dark:text-gray-300">
                    <span className="inline-block rounded-lg border bg-white/70 dark:bg-gray-950/30 px-3 py-2 shadow-sm">
                      暂无论文（先创建一份档案）
                    </span>
                  </div>
                )}

                {!error && !isLoading && papers.length > 0 && (
                  <>
                    {viewMode === 'card' ? (
                      <UserPaperCardView
                        papers={papers}
                        onViewDetails={handleViewDetails}
                        onToggleFavorite={handleToggleFavorite}
                        onDelete={handleDelete}
                        onCheckParseProgress={handleCheckParseProgress}
                        checkingProgressPaperId={checkingProgress}
                      />
                    ) : (
                      <UserPaperTableView
                        papers={papers}
                        onViewDetails={handleViewDetails}
                        onToggleFavorite={handleToggleFavorite}
                        onDelete={handleDelete}
                        onCheckParseProgress={handleCheckParseProgress}
                        checkingProgress={checkingProgress}
                      />
                    )}
                  </>
                )}
              </div>
            </div>

            {totalPages > 1 && (
              <div className="shrink-0 flex justify-center items-center gap-2 mt-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={!hasPrev}
                  className="bg-white/80 dark:bg-gray-900/50 active:translate-y-[1px] active:shadow-none"
                >
                  上一页
                </Button>

                <span className="text-sm text-gray-700 dark:text-gray-300 font-mono">
                  第 {currentPage} 页，共 {totalPages} 页
                </span>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={!hasNext}
                  className="bg-white/80 dark:bg-gray-900/50 active:translate-y-[1px] active:shadow-none"
                >
                  下一页
                </Button>
              </div>
            )}
          </div>
        </div>

        <CreatePaperDialog
          open={showCreateDialog}
          onOpenChange={setShowCreateDialog}
          paperType="user"
          onSuccess={() => {
            handleForceRefresh();
            router.push('/my-papers');
          }}
        />
      </div>
    </div>
  );
};

export default MyPapersPage;
