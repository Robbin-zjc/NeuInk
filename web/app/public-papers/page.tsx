'use client';

import React, { useState, useCallback, useMemo, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Plus, RefreshCw, LibraryBig, Search, Bookmark, Layers } from 'lucide-react';
import { toast } from 'sonner';
import {
  PublicPaper,
  usePublicPaperListQuery,
  useAdminPaperListQuery,
  useCopyPublicPaperToUser,
  useCreatePublicPaperMutation,
} from '@/features/papers';
import type { UsePublicPaperListParams } from '@/features/papers/public-papers/application/hooks/usePublicPaperListQuery';
import type { UseAdminPaperListParams } from '@/features/papers/public-papers/application/hooks/useAdminPaperListQuery';

// 通用组件（不改内部）
import { PaperSearchBar, ViewToggle, type ViewMode } from '@/features/papers/shared/ui';

// 公共论文特有组件（不改内部）
import {
  PublicPaperFilters,
  AdminPaperFilters,
  type AdminPaperFiltersState,
  PublicPaperCardView,
  PublicPaperTableView,
  AdminPaperTableView,
  EditPublicPaperMetadataDialog,
} from '@/features/papers/public-papers/ui';
import { CreatePaperDialog } from '@/features/papers/shared/components/CreatePaperDialog';
import { AddToLibraryDialog } from '@/features/papers/public-papers/ui/components/addToLibraryDialog';
import { useCheckPapersInLibrary } from '@/features/papers/public-papers/application/hooks/useCheckPapersInLibrary';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { useApp, PageType } from '@/contexts/AppContext';
import { UserRole } from '@/features/users/domain/models';
import { CreateUserPaperFromPublicRequest } from '@/features/papers/shared/infrastructure/apiTypes';
import { publicPaperApi } from '@/features/papers/public-papers/infrastructure/publicPaperApi';
import { PublicPaperAccessContextImpl } from '@/features/papers/public-papers/domain/publicPaperAccessContext';

const QUICK_INDEX = [
  { label: 'ACL', value: 'ACL' },
  { label: 'NeurIPS', value: 'NeurIPS' },
  { label: 'ICML', value: 'ICML' },
  { label: 'ICLR', value: 'ICLR' },
  { label: 'EMNLP', value: 'EMNLP' },
  { label: 'CVPR', value: 'CVPR' },
  { label: 'AAAI', value: 'AAAI' },
  { label: 'KDD', value: 'KDD' },
];

const PublicPapersPage: React.FC = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === UserRole.SYSTEM_ADMIN || user?.role === UserRole.LIBRARY_ADMIN;

  const router = useRouter();
  const { openTab } = useApp();

  // 防抖和节流
  const checkProgressTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastCheckTimeRef = useRef<number>(0);

  // 状态管理
  const [viewMode, setViewMode] = useState<ViewMode>('card');
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState<{
    startYear?: number;
    endYear?: number;
    tags?: string[];
    articleType?: string;
    sciQuartile?: string;
    casQuartile?: string;
    ccfRank?: string;
    minImpactFactor?: number;
    maxImpactFactor?: number;
  }>({});
  const [adminFilters, setAdminFilters] = useState<AdminPaperFiltersState>({});
  const [currentPage, setCurrentPage] = useState(1);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showAddToLibraryDialog, setShowAddToLibraryDialog] = useState(false);
  const [selectedPaper, setSelectedPaper] = useState<PublicPaper | null>(null);
  const [checkingProgress, setCheckingProgress] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // 查询参数
  const queryParams: UsePublicPaperListParams = {
    query: searchQuery,
    startYear: filters.startYear,
    endYear: filters.endYear,
    tags: filters.tags,
    articleType: filters.articleType,
    sciQuartile: filters.sciQuartile,
    casQuartile: filters.casQuartile,
    ccfRank: filters.ccfRank,
    minImpactFactor: filters.minImpactFactor,
    maxImpactFactor: filters.maxImpactFactor,
    page: currentPage,
    perPage: 20,
    sortBy: 'createdAt',
    sortOrder: 'desc',
  };

  const adminQueryParams: UseAdminPaperListParams = {
    query: searchQuery,
    startYear: adminFilters.startYear,
    endYear: adminFilters.endYear,
    tags: adminFilters.tags,
    articleType: adminFilters.articleType,
    sciQuartile: adminFilters.sciQuartile,
    casQuartile: adminFilters.casQuartile,
    ccfRank: adminFilters.ccfRank,
    minImpactFactor: adminFilters.minImpactFactor,
    maxImpactFactor: adminFilters.maxImpactFactor,
    visibility: adminFilters.visibility,
    page: currentPage,
    perPage: 20,
    sortBy: 'createdAt',
    sortOrder: 'desc',
  };

  // 数据获取
  const adminQuery = useAdminPaperListQuery(adminQueryParams);
  const publicQuery = usePublicPaperListQuery(queryParams);

  const copyToUserMutation = useCopyPublicPaperToUser();
  useCreatePublicPaperMutation(); // 保持原逻辑

  const queryClient = useQueryClient();
  const { data: papersData, isLoading, error } = isAdmin ? adminQuery : publicQuery;

  const currentPapers = (papersData as any)?.items || [];
  const paperIds = useMemo(() => currentPapers.map((p: PublicPaper) => p.id), [currentPapers]);
  const { existingPaperIds } = useCheckPapersInLibrary(paperIds);

  // 搜索
  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query);
    setCurrentPage(1);
  }, []);

  // 普通过滤
  const handleFiltersChange = useCallback((newFilters: any) => {
    setFilters(newFilters);
    setCurrentPage(1);
  }, []);

  // 管理员过滤
  const handleAdminFiltersChange = useCallback((newFilters: AdminPaperFiltersState) => {
    setAdminFilters(newFilters);
    setCurrentPage(1);
  }, []);

  // 详情
  const handleViewDetails = useCallback(
    (paper: PublicPaper) => {
      openTab(PageType.PUBLIC_PAPER_DETAIL, paper.id);
    },
    [openTab]
  );

  const handleEditPaper = useCallback(
    (paper: PublicPaper) => {
      openTab(PageType.PUBLIC_PAPER_DETAIL, `${paper.id}?edit=true`);
    },
    [openTab]
  );

  const handleDeletePaper = useCallback((_paper: PublicPaper) => {
    // TODO
  }, []);

  // 添加到个人库（仍然打开对话框）
  const handleCopyToUser = useCallback((paper: PublicPaper) => {
    setSelectedPaper(paper);
    setShowAddToLibraryDialog(true);
  }, []);

  const handleConfirmAddToLibrary = useCallback(
    (request: CreateUserPaperFromPublicRequest) => {
      if (!selectedPaper) return;

      copyToUserMutation.mutate(
        { publicPaperId: selectedPaper.id, request },
        {
          onSuccess: () => {
            setShowAddToLibraryDialog(false);
            setSelectedPaper(null);
            queryClient.invalidateQueries({ queryKey: ['user-papers-check'] });
          },
        }
      );
    },
    [selectedPaper, copyToUserMutation, queryClient]
  );

  const handlePageChange = useCallback((page: number) => {
    setCurrentPage(page);
  }, []);

  // 解析进度（原逻辑保留）
  const handleCheckParseProgress = useCallback(
    async (paper: PublicPaper) => {
      if (!user || !isAdmin) return;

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
          const accessContext = new PublicPaperAccessContextImpl(user);
          const result = await publicPaperApi.checkPublicPaperParseProgress(accessContext, paper.id);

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
              duration: 5000,
            });
          } else if (status === 'completed') {
            toast.success('🎉 全部完成', { description: '论文解析和处理已全部完成' });
          } else if (status === 'failed') {
            toast.error('❌ 解析失败', { description: message || '解析过程中出现错误' });
          } else {
            toast.info('📊 状态更新', { description: message || `当前状态: ${status}` });
          }

          handleForceRefresh();
        } catch (err: any) {
          toast.error('查询失败', { description: err?.message || '查看解析进度失败，请稍后重试' });
        } finally {
          setCheckingProgress(null);
        }
      }, 500);
    },
    [user, isAdmin, checkingProgress]
  );

  // 强制刷新
  const handleForceRefresh = useCallback(async () => {
    setIsRefreshing(true);
    
    // 显示提示
    toast.info('正在刷新数据...', {
      description: '正在从缓存或服务器获取最新数据',
      duration: 1000,
    });
    
    if (isAdmin) await queryClient.invalidateQueries({ queryKey: ['admin-papers'] });
    else await queryClient.invalidateQueries({ queryKey: ['public-papers'] });
    
    // 即使是缓存，也至少显示500ms的动画
    setTimeout(() => {
      setIsRefreshing(false);
    }, 500);
  }, [queryClient, isAdmin]);

  const papers = (papersData as any)?.items || [];
  const totalPages = (papersData as any)?.pages || 0;
  const hasPrev = (papersData as any)?.has_prev || false;
  const hasNext = (papersData as any)?.has_next || false;

  // 左侧索引：点击快速过滤 categories
  const activeCategory = '';

  const applyQuickCategory = useCallback(
    (value: string) => {
      setCurrentPage(1);
      // 移除了 categories 相关逻辑，因为不再使用分类
    },
    [isAdmin]
  );

return (
  <div className="h-full w-full">
    {/* 背景：资料室氛围（去蓝，只保留暖光/木色） */}
    <div className="h-full w-full bg-[radial-gradient(1200px_circle_at_18%_8%,rgba(255,244,214,0.75),rgba(255,255,255,0)_58%),radial-gradient(900px_circle_at_88%_12%,rgba(196,150,90,0.22),rgba(255,255,255,0)_60%),linear-gradient(180deg,rgba(252,249,242,1),rgba(245,240,230,1))]">
      <div className="flex h-full gap-6 p-6">
        {/* 左侧 - 精致拟物风格 */}
        <aside className="w-[320px] lg:w-[360px] xl:w-[380px] shrink-0">
          <div className="h-full relative">
            {/* 木质背景框架（弱木纹 + 柔阴影） */}
            <div className="absolute inset-0 rounded-3xl overflow-hidden bg-[linear-gradient(135deg,rgba(120,75,40,.72),rgba(92,58,30,.80))] shadow-[0_18px_50px_rgba(0,0,0,.18),inset_0_1px_0_rgba(255,255,255,.12)]">
              {/* 极淡木纹：低频、低对比（别用密集 repeating） */}
              <div className="absolute inset-0 opacity-[0.10] bg-[repeating-linear-gradient(90deg,rgba(255,255,255,.45)_0_1px,transparent_1px_14px)]" />
            </div>

            {/* 内部容器：纸板内衬（更克制） */}
            <div className="relative h-full m-2 p-2 rounded-2xl bg-[linear-gradient(180deg,rgba(255,251,242,.94),rgba(248,243,230,.94))] shadow-[inset_0_1px_0_rgba(255,255,255,.65),inset_0_-1px_0_rgba(0,0,0,.05)] overflow-hidden flex flex-col">
              {/* 顶部牌匾：细致压边（不要厚木板） */}
              <div className="shrink-0 px-2 pt-2">
                <div className="rounded-2xl border border-black/10 bg-[linear-gradient(180deg,rgba(136,90,52,.76),rgba(108,70,38,.86))] shadow-[0_10px_24px_rgba(0,0,0,.14),inset_0_1px_0_rgba(255,255,255,.14)] px-4 py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded-full bg-[linear-gradient(180deg,rgba(210,160,95,.55),rgba(165,120,65,.70))] shadow-[0_8px_18px_rgba(0,0,0,.18),inset_0_1px_0_rgba(255,255,255,.22)]">
                          <LibraryBig className="h-4 w-4 text-amber-50/95" />
                        </div>
                        <h1 className="text-xl font-bold text-amber-50/95 drop-shadow-[0_1px_2px_rgba(0,0,0,.25)]">
                          {isAdmin ? '论文库管理' : '公共论文库'}
                        </h1>
                      </div>
                      <p className="mt-1 text-sm text-amber-100/80 drop-shadow-[0_1px_1px_rgba(0,0,0,.18)]">
                        {isAdmin ? '资料室 · 管理所有论文（草稿/已发布/隐藏）' : '资料室 · 浏览系统公开论文资源'}
                      </p>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        variant="skeuomorphic"
                        size="sm"
                        onClick={handleForceRefresh}
                        className="whitespace-nowrap relative z-10"
                        disabled={isLoading || isRefreshing}
                      >
                        <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${(isLoading || isRefreshing) ? 'animate-spin' : ''}`} />
                        刷新
                      </Button>
                      {isAdmin && (
                        <Button
                          variant="skeuomorphicWood"
                          size="sm"
                          onClick={() => setShowCreateDialog(true)}
                          className="whitespace-nowrap"
                        >
                          <Plus className="h-3.5 w-3.5 mr-1.5" />
                          创建
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* 左侧内容区：可滚动（统一用“轻拟物面板”） */}
              <div className="flex-1 overflow-y-auto px-2 pb-2 pt-4 space-y-4">
                {/* 搜索外壳：轻描边 + 柔阴影（去掉 2px border 和纹理层） */}
                <div className="rounded-xl border border-[rgba(123,92,54,.22)] bg-[linear-gradient(180deg,rgba(255,250,235,.88),rgba(246,237,214,.88))] shadow-[0_10px_24px_rgba(0,0,0,.10),inset_0_1px_0_rgba(255,255,255,.55)]">
                  <div className="flex items-center gap-3 px-4 pt-4">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full border border-[rgba(123,92,54,.25)] bg-[linear-gradient(180deg,rgba(255,247,228,.95),rgba(236,220,185,.95))] shadow-[0_8px_16px_rgba(0,0,0,.10),inset_0_1px_0_rgba(255,255,255,.60)]">
                      <Search className="h-3.5 w-3.5 text-[rgba(90,58,30,.85)]" />
                    </div>
                    <div className="text-sm font-semibold text-[rgba(90,58,30,.90)]">检索</div>
                  </div>
                  <div className="px-4 pb-4 pt-3">
                    <PaperSearchBar onSearch={handleSearch} />
                  </div>
                </div>

                {/* 视图切换：同一视觉语言 */}
                <div className="flex items-center justify-between rounded-xl border border-[rgba(123,92,54,.22)] bg-[linear-gradient(180deg,rgba(255,250,235,.88),rgba(246,237,214,.88))] px-4 py-3 shadow-[0_10px_24px_rgba(0,0,0,.10),inset_0_1px_0_rgba(255,255,255,.55)]">
                  <div className="text-sm font-semibold text-[rgba(90,58,30,.90)]">视图</div>
                  <ViewToggle viewMode={viewMode} onViewModeChange={setViewMode} />
                </div>

                {/* 筛选器：轻拟物，去厚重 */}
                <div className="rounded-xl border border-[rgba(123,92,54,.22)] bg-[linear-gradient(180deg,rgba(255,250,235,.88),rgba(246,237,214,.88))] shadow-[0_10px_24px_rgba(0,0,0,.10),inset_0_1px_0_rgba(255,255,255,.55)] overflow-hidden">
                  {isAdmin ? (
                    <AdminPaperFilters filters={adminFilters} onFiltersChange={handleAdminFiltersChange} />
                  ) : (
                    <PublicPaperFilters filters={filters} onFiltersChange={handleFiltersChange} />
                  )}
                </div>

                {/* 快速索引：按钮改成“纸板按钮”，对比更克制 */}
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-[rgba(90,58,30,.85)] mb-2">
                    <div className="p-1 rounded-full bg-[linear-gradient(180deg,rgba(210,160,95,.45),rgba(165,120,65,.65))] shadow-[0_8px_16px_rgba(0,0,0,.12),inset_0_1px_0_rgba(255,255,255,.22)]">
                      <Bookmark className="h-3 w-3 text-amber-50/95" />
                    </div>
                    快速索引
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => applyQuickCategory('')}
                      className={[
                        'rounded-lg px-2 py-1.5 text-xs font-semibold text-left transition-all',
                        'border border-[rgba(123,92,54,.22)]',
                        'shadow-[0_8px_18px_rgba(0,0,0,.10),inset_0_1px_0_rgba(255,255,255,.55)]',
                        !activeCategory
                          ? [
                              'bg-[linear-gradient(180deg,rgba(240,226,196,.95),rgba(226,206,170,.95))]',
                              'text-[rgba(60,38,20,.95)]',
                              'border-[rgba(123,92,54,.32)]',
                              'shadow-[0_10px_22px_rgba(0,0,0,.14),inset_0_1px_0_rgba(255,255,255,.35)]',
                            ].join(' ')
                          : [
                              'bg-[linear-gradient(180deg,rgba(255,252,245,.90),rgba(244,236,215,.90))]',
                              'text-[rgba(90,58,30,.88)]',
                              'hover:shadow-[0_10px_22px_rgba(0,0,0,.12),inset_0_1px_0_rgba(255,255,255,.55)]',
                              'hover:-translate-y-px',
                            ].join(' '),
                      ].join(' ')}
                    >
                      全部
                    </button>

                    {QUICK_INDEX.slice(0, 6).map((it) => {
                      const active = activeCategory === it.value;
                      return (
                        <button
                          key={it.value}
                          type="button"
                          onClick={() => applyQuickCategory(it.value)}
                          className={[
                            'rounded-lg px-2 py-1.5 text-xs font-semibold text-left transition-all',
                            'border border-[rgba(123,92,54,.22)]',
                            'shadow-[0_8px_18px_rgba(0,0,0,.10),inset_0_1px_0_rgba(255,255,255,.55)]',
                            active
                              ? [
                                  'bg-[linear-gradient(180deg,rgba(240,226,196,.95),rgba(226,206,170,.95))]',
                                  'text-[rgba(60,38,20,.95)]',
                                  'border-[rgba(123,92,54,.32)]',
                                  'shadow-[0_10px_22px_rgba(0,0,0,.14),inset_0_1px_0_rgba(255,255,255,.35)]',
                                ].join(' ')
                              : [
                                  'bg-[linear-gradient(180deg,rgba(255,252,245,.90),rgba(244,236,215,.90))]',
                                  'text-[rgba(90,58,30,.88)]',
                                  'hover:shadow-[0_10px_22px_rgba(0,0,0,.12),inset_0_1px_0_rgba(255,255,255,.55)]',
                                  'hover:-translate-y-px',
                                ].join(' '),
                          ].join(' ')}
                        >
                          {it.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* 中间书架 */}
        <main className="flex-1 min-w-0">
          {/* 外框：允许 overflow-visible，hover 抽出不裁剪 */}
          <div
            className={[
              'h-full rounded-3xl border border-black/10',
              'shadow-[0_18px_50px_rgba(0,0,0,0.16)]',
              'overflow-visible',
              /* 书架底：木色 + 极淡层次（去强条纹） */
              'bg-[linear-gradient(180deg,rgba(120,70,35,0.18),rgba(255,255,255,0)_24%),radial-gradient(900px_520px_at_15%_0%,rgba(255,240,210,.35),rgba(255,255,255,0)_55%),radial-gradient(900px_520px_at_90%_10%,rgba(190,140,85,.22),rgba(255,255,255,0)_60%)]',
            ].join(' ')}
          >
            <div className="h-full p-6">
              <div className="mb-5 flex items-end justify-between gap-4">
                <div>
                  <div className="text-sm text-[rgba(60,38,20,.75)]">资料室 · 文件柜 / 书架</div>
                  <div className="text-2xl font-semibold text-[rgba(35,24,14,.92)]">
                    {isAdmin ? '系统配置论文（管理）' : '系统配置论文（公共库）'}
                  </div>
                </div>
              </div>

              {/* 内容区：外层允许溢出，内层滚动 */}
              <div className="h-[calc(100%-64px)] rounded-2xl border border-black/10 bg-white/55 backdrop-blur-[2px] shadow-inner overflow-visible relative">
                <div className="h-full p-4 overflow-auto relative">
                  {error ? (
                    <div className="flex flex-col items-center justify-center h-full text-center">
                      <div className="text-6xl mb-4">📚</div>
                      <h3 className="text-lg font-medium mb-2">加载失败</h3>
                      <p className="text-gray-500 max-w-md">加载论文列表时出现错误，请稍后重试。</p>
                      <Button variant="outline" className="mt-4" onClick={() => window.location.reload()}>
                        重新加载
                      </Button>
                    </div>
                  ) : viewMode === 'card' ? (
                    <PublicPaperCardView
                      papers={papers}
                      isLoading={isLoading}
                      onViewDetails={handleViewDetails}
                      onCopyToUser={handleCopyToUser}
                      isAuthenticated={!!user}
                      existingPaperIds={existingPaperIds}
                      isAdmin={isAdmin}
                      onCheckParseProgress={handleCheckParseProgress}
                      checkingProgressPaperId={checkingProgress}
                    />
                  ) : isAdmin ? (
                    <AdminPaperTableView
                      papers={papers}
                      isLoading={isLoading}
                      currentUserRole={user?.role || UserRole.USER}
                      onViewDetails={handleViewDetails}
                      onEdit={handleEditPaper}
                      onDelete={handleDeletePaper}
                      onCheckParseProgress={handleCheckParseProgress}
                      checkingProgressPaperId={checkingProgress}
                    />
                  ) : (
                    <PublicPaperTableView
                      papers={papers}
                      isLoading={isLoading}
                      onViewDetails={handleViewDetails}
                      onCopyToUser={handleCopyToUser}
                      isAuthenticated={!!user}
                      existingPaperIds={existingPaperIds}
                    />
                  )}

                  {totalPages > 1 && (
                    <div className="flex justify-center items-center gap-2 mt-6">
                      <Button variant="outline" size="sm" onClick={() => handlePageChange(currentPage - 1)} disabled={!hasPrev}>
                        上一页
                      </Button>
                      <span className="text-sm text-[rgba(60,38,20,.75)]">
                        第 {currentPage} 页，共 {totalPages} 页
                      </span>
                      <Button variant="outline" size="sm" onClick={() => handlePageChange(currentPage + 1)} disabled={!hasNext}>
                        下一页
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* 对话框区域：原样保留 */}
          {isAdmin && (
            <CreatePaperDialog
              open={showCreateDialog}
              onOpenChange={setShowCreateDialog}
              paperType="public"
              onSuccess={() => {
                handleForceRefresh();
                router.push('/public-papers');
              }}
            />
          )}

          {isAdmin && <EditPublicPaperMetadataDialog open={showEditDialog} onOpenChange={setShowEditDialog} paper={null} />}

          <AddToLibraryDialog
            open={showAddToLibraryDialog}
            onOpenChange={setShowAddToLibraryDialog}
            paper={selectedPaper}
            onConfirm={handleConfirmAddToLibrary}
            isLoading={copyToUserMutation.isPending}
          />
        </main>
      </div>
    </div>
  </div>
);

};

export default PublicPapersPage;
