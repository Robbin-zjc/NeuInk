'use client';

import React, { useMemo, useState } from 'react';
import { PublicPaper } from '@/features/papers/shared/domain';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Check, Library, Quote, BookOpen, TextQuote, Tag } from 'lucide-react';
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useApp } from '@/contexts/AppContext';
import { PageType } from '@/types/pages';

export interface PublicPaperCardViewProps {
  papers: PublicPaper[];
  isLoading?: boolean;
  onViewDetails: (paper: PublicPaper) => void;
  onCopyToUser: (paper: PublicPaper) => void;
  isAuthenticated?: boolean;
  existingPaperIds?: Set<string>;
  isAdmin?: boolean;
  onCheckParseProgress?: (paper: PublicPaper) => void;
  checkingProgressPaperId?: string | null;
}

export const PublicPaperCardView: React.FC<PublicPaperCardViewProps> = ({
  papers,
  isLoading = false,
  onViewDetails,
  onCopyToUser,
  isAuthenticated = false,
  existingPaperIds = new Set(),
  isAdmin = false,
  onCheckParseProgress,
  checkingProgressPaperId,
}) => {
  const { openTab } = useApp();
  
  // 盖章动画状态控制
  const [stampHitId, setStampHitId] = useState<string | null>(null);
  
  // 查询解析进度loading状态控制
  const [checkingProgressIds, setCheckingProgressIds] = useState<Set<string>>(new Set());

  // --- Helpers ---
  const toCNVisibility = (v: any) => {
    const raw = String(v ?? '').trim().toLowerCase();
    if (['published', 'publish', 'public', '已发布', '发布'].includes(raw)) return '已发布';
    return raw || '未配置';
  };

  const fmt = (v: any) => (v === null || v === undefined || String(v).trim() === '') ? '未配置' : String(v);
  const fmtArr = (arr: any) => (!Array.isArray(arr) || arr.length === 0) ? '未配置' : arr.join('、');
  
  const authorsLine = useMemo(() => {
    return (paper: PublicPaper) => {
      const names = paper.metadata.authors?.slice?.(0, 3)?.map((a: any) => a.name)?.join?.(', ') || '暂无作者信息';
      const total = paper.metadata.authors?.length || 0;
      return total > 3 ? `${names} 等` : names;
    };
  }, []);

  // --- 盖章逻辑 ---
  const handleStampAndCopy = (e: React.MouseEvent, paper: PublicPaper) => {
    e.stopPropagation(); // 阻止触发查看详情
    if (stampHitId === paper.id) return;

    // 1. 触发盖章动画
    setStampHitId(paper.id);

    // 2. 动画播放中途执行业务逻辑 (模拟印章落下的瞬间)
    setTimeout(() => {
      onCopyToUser(paper);
    }, 250);

    // 3. 动画结束，重置状态（此时 existingPaperIds 应该已经包含了该 ID，界面会变为静态印章）
    setTimeout(() => {
      setStampHitId((prev) => (prev === paper.id ? null : prev));
    }, 600);
  };

  // --- 查询解析进度逻辑 ---
  const handleCheckParseProgress = async (paper: PublicPaper) => {
    if (checkingProgressIds.has(paper.id)) return;
    
    // 添加到loading状态
    setCheckingProgressIds(prev => new Set(prev).add(paper.id));
    
    try {
      // 调用查询解析进度的回调
      if (onCheckParseProgress) {
        await onCheckParseProgress(paper);
      }
      
      // 使用 AppContext 的 openTab 方法跳转到解析审核页面
      // 根据论文类型判断跳转路径
      const isUserPaper = existingPaperIds.has(paper.id);
      if (isUserPaper) {
        openTab(PageType.USER_PAPER_PARSE_REVIEW, paper.id);
      } else {
        openTab(PageType.PUBLIC_PAPER_PARSE_REVIEW, paper.id);
      }
    } finally {
      // 移除loading状态
      setCheckingProgressIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(paper.id);
        return newSet;
      });
    }
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-10 px-4 py-8">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="aspect-[210/297] rounded bg-gray-200 dark:bg-gray-800 animate-pulse" />
        ))}
      </div>
    );
  }

  if (papers.length === 0) {
    return <div className="text-center py-20 text-gray-400 font-serif">暂无可展示的论文</div>;
  }

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-12 px-6 py-8">
        {papers.map((paper) => {
          const alreadyInLibrary = existingPaperIds.has(paper.id);
          const md: any = paper.metadata as any;
          const isStamping = stampHitId === paper.id;
          
          // 详情数据准备
          const detailRows = [
            { icon: <Tag className="w-3 h-3"/>, label: "分区", value: `${fmt(md?.sci_quartile)} / ${fmt(md?.cas_quartile)}` },
            { icon: <TextQuote className="w-3 h-3"/>, label: "类型", value: fmt(md?.article_type) },
            { icon: <BookOpen className="w-3 h-3"/>, label: "CCF", value: md?.ccf_rank ? `CCF ${md.ccf_rank}` : '未配置' },
            { icon: <Quote className="w-3 h-3"/>, label: "影响因子", value: md?.impact_factor ? `${md.impact_factor}` : '未配置' },
            { icon: <Tag className="w-3 h-3"/>, label: "标签", value: fmtArr(md?.tags) },
          ];

          return (
            <HoverCard key={paper.id} openDelay={200} closeDelay={100}>
              {/* Trigger 包裹整个书籍卡片 */}
              <HoverCardTrigger asChild>
                <div
                  onClick={() => onViewDetails(paper)}
                  className={[
                    'group relative w-full aspect-[210/297] cursor-pointer perspective-1000',
                    isStamping ? 'paper-shake' : '' // 盖章时纸张震动
                  ].join(' ')}
                >
                  {/* === 书籍实体 === */}
                  <div
                    className={[
                      'relative w-full h-full transition-all duration-300 ease-out',
                      'bg-[#fdfbf7] dark:bg-[#1c1c1c]', // 米白纸张 / 深黑背景
                      'rounded-[3px]',
                      'border-l-[6px] border-l-gray-300/60 dark:border-l-gray-700/60', // 书脊
                      // 拟物阴影
                      'shadow-[2px_4px_16px_rgba(0,0,0,0.06),1px_1px_4px_rgba(0,0,0,0.02)]',
                      'dark:shadow-[0_4px_20px_rgba(0,0,0,0.4)]',
                      // Hover 浮起效果
                      'group-hover:-translate-y-2 group-hover:shadow-[6px_16px_32px_rgba(0,0,0,0.12)]',
                      'group-hover:dark:shadow-[0_12px_36px_rgba(0,0,0,0.5)]'
                    ].join(' ')}
                  >
                    {/* 纸张纹理层 */}
                    <div className="absolute inset-0 opacity-[0.03] bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] pointer-events-none" />
                    
                    {/* 封面内容布局 */}
                    <div className="relative h-full flex flex-col p-6 z-10">
                      {/* 年份水印 */}
                      <div className="absolute top-4 right-4 text-6xl font-serif font-black text-black/[0.04] dark:text-white/[0.04] select-none pointer-events-none">
                        {paper.metadata.year || 'PAPER'}
                      </div>

                      {/* 顶部 Badge */}
                      <div className="flex gap-2 mb-6">
                         {md?.article_type && <Badge variant="secondary" className="text-[10px] h-5 bg-black/5 dark:bg-white/10">{md.article_type}</Badge>}
                      </div>

                      {/* 标题 */}
                      <h3 className="font-serif text-lg leading-snug font-bold text-gray-900 dark:text-gray-100 line-clamp-4 mb-3 tracking-wide group-hover:text-blue-700 dark:group-hover:text-blue-400 transition-colors">
                        {paper.metadata.title}
                      </h3>

                      {/* 作者 */}
                      <div className="flex items-start gap-2 text-xs text-gray-500 dark:text-gray-400 italic">
                        <span className="line-clamp-2">{authorsLine(paper)}</span>
                      </div>

                      {/* --- 盖章/收录状态展示 (静态或动态) --- */}
                      
                      {/* 1. 动态盖章动画 (正在点击时) */}
                      {isStamping && (
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 pointer-events-none">
                          <div className="stamp-hit">
                             <div className="stamp-mark">
                                <div className="stamp-ring" />
                                <div className="stamp-inner-ring" />
                                <div className="stamp-text">已收录</div>
                             </div>
                          </div>
                        </div>
                      )}

                      {/* 2. 静态印章 (已收录状态) */}
                      {!isStamping && alreadyInLibrary && (
                        <div className="absolute top-[40%] right-4 rotate-[-12deg] opacity-80 z-20 pointer-events-none mix-blend-multiply dark:mix-blend-normal">
                          <div className="w-24 h-24 rounded-full border-4 border-red-700/40 dark:border-red-500/40 flex items-center justify-center p-1 mask-image">
                             <div className="w-full h-full rounded-full border border-red-700/60 dark:border-red-500/60 flex items-center justify-center">
                                <span className="text-red-800 dark:text-red-400 font-black text-sm tracking-widest uppercase transform -rotate-6">
                                  COLLECTED
                                </span>
                             </div>
                          </div>
                        </div>
                      )}

                      {/* 底部按钮区 (绝对定位以保证位置统一) */}
                      <div className="absolute bottom-6 left-4 right-4 z-30">
                        {isAuthenticated ? (
                          (() => {
                            // 获取解析状态
                            const parseStatus = paper.parse_status?.status || 'idle';
                           
                            // 根据解析状态显示不同按钮
                            switch (parseStatus) {
                              case 'idle':
                                return alreadyInLibrary ? (
                                  <Button
                                    disabled
                                    variant="ghost"
                                    className="w-full h-9 bg-gray-100/50 dark:bg-black/20 text-gray-400 border border-gray-200/50 dark:border-white/5 cursor-not-allowed text-xs"
                                  >
                                    <Check className="w-3.5 h-3.5 mr-1.5" /> 已在个人库
                                  </Button>
                                ) : (
                                  <Button
                                    variant="outline"
                                    onClick={(e) => handleStampAndCopy(e, paper)}
                                    className="w-full h-9 shadow-sm hover:shadow-md border-gray-300 dark:border-gray-600 bg-white/80 dark:bg-black/40 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-700 dark:hover:text-red-400 hover:border-red-200 dark:hover:border-red-800 transition-all active:scale-[0.98]"
                                  >
                                    <Library className="w-3.5 h-3.5 mr-1.5" /> 收录到个人库
                                  </Button>
                                );
                              
                              case 'mineru-parsing':
                                return isAdmin ? (
                                  <Button
                                    variant="outline"
                                    onClick={(e) => {
                                      e.stopPropagation(); // 阻止触发查看详情
                                      handleCheckParseProgress(paper);
                                    }}
                                    disabled={checkingProgressIds.has(paper.id)}
                                    className="w-full h-9 shadow-sm hover:shadow-md border-blue-300 dark:border-blue-600 bg-white/80 dark:bg-black/40 hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:text-blue-700 dark:hover:text-blue-400 hover:border-blue-200 dark:hover:border-blue-800 transition-all active:scale-[0.98]"
                                  >
                                    {checkingProgressIds.has(paper.id) ? (
                                      <>
                                        <div className="w-3.5 h-3.5 mr-1.5 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
                                        查询中...
                                      </>
                                    ) : (
                                      <>
                                        <Library className="w-3.5 h-3.5 mr-1.5" /> 查询解析状态
                                      </>
                                    )}
                                  </Button>
                                ) : (
                                  <Button
                                    disabled
                                    variant="outline"
                                    className="w-full h-9 bg-blue-100/50 dark:bg-blue-900/20 text-blue-400 border border-blue-200/50 dark:border-blue-800/5 cursor-not-allowed text-xs"
                                  >
                                    <Library className="w-3.5 h-3.5 mr-1.5" /> 解析中...
                                  </Button>
                                );
                              
                              case 'parse-review':
                                return (
                                  <Button
                                    variant="outline"
                                    onClick={(e) => {
                                      e.stopPropagation(); // 阻止触发查看详情
                                      // 直接跳转到解析审核页面，不需要查询进度
                                      const isUserPaper = existingPaperIds.has(paper.id);
                                      if (isUserPaper) {
                                        openTab(PageType.USER_PAPER_PARSE_REVIEW, paper.id);
                                      } else {
                                        openTab(PageType.PUBLIC_PAPER_PARSE_REVIEW, paper.id);
                                      }
                                    }}
                                    className="w-full h-9 shadow-sm hover:shadow-md border-green-300 dark:border-green-600 bg-white/80 dark:bg-black/40 hover:bg-green-50 dark:hover:bg-green-900/20 hover:text-green-700 dark:hover:text-green-400 hover:border-green-200 dark:hover:border-green-800 transition-all active:scale-[0.98]"
                                  >
                                    <Library className="w-3.5 h-3.5 mr-1.5" /> 审核解析结果
                                  </Button>
                                );
                              
                              case 'select-section':
                                return (
                                  <Button
                                    variant="outline"
                                    onClick={(e) => {
                                      e.stopPropagation(); // 阻止触发查看详情
                                      // 直接跳转到解析审核页面，不需要查询进度
                                      const isUserPaper = existingPaperIds.has(paper.id);
                                      if (isUserPaper) {
                                        openTab(PageType.USER_PAPER_PARSE_REVIEW, paper.id);
                                      } else {
                                        openTab(PageType.PUBLIC_PAPER_PARSE_REVIEW, paper.id);
                                      }
                                    }}
                                    className="w-full h-9 shadow-sm hover:shadow-md border-purple-300 dark:border-purple-600 bg-white/80 dark:bg-black/40 hover:bg-purple-50 dark:hover:bg-purple-900/20 hover:text-purple-700 dark:hover:text-purple-400 hover:border-purple-200 dark:hover:border-purple-800 transition-all active:scale-[0.98]"
                                  >
                                    <Library className="w-3.5 h-3.5 mr-1.5" /> 选择章节和参考文献
                                  </Button>
                                );
                              
                              case 'completed':
                                return alreadyInLibrary ? (
                                  <Button
                                    disabled
                                    variant="ghost"
                                    className="w-full h-9 bg-gray-100/50 dark:bg-black/20 text-gray-400 border border-gray-200/50 dark:border-white/5 cursor-not-allowed text-xs"
                                  >
                                    <Check className="w-3.5 h-3.5 mr-1.5" /> 已在个人库
                                  </Button>
                                ) : (
                                  <Button
                                    variant="outline"
                                    onClick={(e) => handleStampAndCopy(e, paper)}
                                    className="w-full h-9 shadow-sm hover:shadow-md border-gray-300 dark:border-gray-600 bg-white/80 dark:bg-black/40 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-700 dark:hover:text-red-400 hover:border-red-200 dark:hover:border-red-800 transition-all active:scale-[0.98]"
                                  >
                                    <Library className="w-3.5 h-3.5 mr-1.5" /> 收录到个人库
                                  </Button>
                                );
                              
                              case 'failed':
                                return (
                                  <Button
                                    variant="outline"
                                    onClick={(e) => {
                                      e.stopPropagation(); // 阻止触发查看详情
                                      handleCheckParseProgress(paper);
                                    }}
                                    disabled={checkingProgressIds.has(paper.id)}
                                    className="w-full h-9 shadow-sm hover:shadow-md border-red-300 dark:border-red-600 bg-white/80 dark:bg-black/40 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-700 dark:hover:text-red-400 hover:border-red-200 dark:hover:border-red-800 transition-all active:scale-[0.98]"
                                  >
                                    {checkingProgressIds.has(paper.id) ? (
                                      <>
                                        <div className="w-3.5 h-3.5 mr-1.5 animate-spin rounded-full border-2 border-red-600 border-t-transparent" />
                                        处理中...
                                      </>
                                    ) : (
                                      <>
                                        <Library className="w-3.5 h-3.5 mr-1.5" /> 重新解析
                                      </>
                                    )}
                                  </Button>
                                );
                              
                              default:
                                return alreadyInLibrary ? (
                                  <Button
                                    disabled
                                    variant="ghost"
                                    className="w-full h-9 bg-gray-100/50 dark:bg-black/20 text-gray-400 border border-gray-200/50 dark:border-white/5 cursor-not-allowed text-xs"
                                  >
                                    <Check className="w-3.5 h-3.5 mr-1.5" /> 已在个人库
                                  </Button>
                                ) : (
                                  <Button
                                    variant="outline"
                                    onClick={(e) => handleStampAndCopy(e, paper)}
                                    className="w-full h-9 shadow-sm hover:shadow-md border-gray-300 dark:border-gray-600 bg-white/80 dark:bg-black/40 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-700 dark:hover:text-red-400 hover:border-red-200 dark:hover:border-red-800 transition-all active:scale-[0.98]"
                                  >
                                    <Library className="w-3.5 h-3.5 mr-1.5" /> 收录到个人库
                                  </Button>
                                );
                            }
                          })()
                        ) : (
                          <div className="text-center text-[10px] text-gray-300 select-none">登录以收录</div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* 底部放置阴影 (模拟书本放在架子上的接触面) */}
                  <div className="absolute -bottom-3 left-3 right-3 h-3 bg-black/10 blur-md transition-all duration-300 group-hover:scale-95 group-hover:opacity-60" />
                </div>
              </HoverCardTrigger>

              {/* === HoverCard 弹出详情 (侧边展示，不遮挡) === */}
              <HoverCardContent 
                side="right" 
                align="start" 
                sideOffset={16}
                className="w-[280px] p-0 overflow-hidden rounded-xl border border-gray-200 dark:border-gray-700 bg-white/95 dark:bg-zinc-900/95 shadow-xl backdrop-blur-sm z-50"
              >
                <div className="bg-gray-50/50 dark:bg-white/5 px-4 py-3 border-b border-gray-100 dark:border-gray-800">
                  <h4 className="font-semibold text-sm text-gray-900 dark:text-gray-100">详细信息</h4>
                  <p className="text-[10px] text-gray-500 mt-0.5">Paper Metadata</p>
                </div>
                
                <ScrollArea className="max-h-[300px]">
                  <div className="p-4 space-y-4">
                    {detailRows.map((row, idx) => (
                      <div key={idx} className="flex items-start gap-3">
                        <div className="mt-0.5 text-gray-400 shrink-0">{row.icon}</div>
                        <div className="flex-1">
                          <p className="text-[10px] text-gray-500 font-medium mb-0.5">{row.label}</p>
                          <p className="text-xs text-gray-700 dark:text-gray-300 leading-relaxed font-medium">
                            {row.value}
                          </p>
                        </div>
                      </div>
                    ))}
                    
                    {/* 补充说明 */}
                    <div className="pt-2 border-t border-dashed border-gray-200 dark:border-gray-700">
                      <p className="text-[10px] text-gray-400 leading-tight">
                        点击书籍封面可进入详情页查看更多完整数据。
                      </p>
                    </div>
                  </div>
                </ScrollArea>
              </HoverCardContent>
            </HoverCard>
          );
        })}
      </div>

      {/* 动效样式定义 */}
      <style jsx global>{`
        /* 纸张被盖章时的震动 */
        .paper-shake {
          animation: paperShake 400ms ease-in-out;
        }
        @keyframes paperShake {
          0% { transform: translateX(0); }
          25% { transform: translateX(-2px) rotateY(-2deg); }
          50% { transform: translateX(2px) rotateY(2deg); }
          75% { transform: translateX(-1px); }
          100% { transform: translateX(0); }
        }

        /* 印章下落冲击 */
        .stamp-hit {
          animation: stampHit 300ms cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards;
          transform-origin: center;
        }
        @keyframes stampHit {
          0% { transform: scale(3) rotate(-15deg); opacity: 0; }
          100% { transform: scale(1) rotate(-6deg); opacity: 1; }
        }

        /* 印章样式 */
        .stamp-mark {
          width: 100px;
          height: 100px;
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          color: rgba(185, 28, 28, 0.9);
          /* 混合模式让印章看起来是印在纸上的 */
          mix-blend-mode: multiply; 
        }
        .dark .stamp-mark {
          color: rgba(248, 113, 113, 0.9);
          mix-blend-mode: normal;
        }

        .stamp-ring {
          position: absolute;
          inset: 0;
          border: 3px solid currentColor;
          border-radius: 50%;
          opacity: 0.8;
          /* 模拟印泥不均匀 */
          mask-image: linear-gradient(45deg, black 40%, transparent 45%, black 50%);
        }
        
        .stamp-inner-ring {
          position: absolute;
          inset: 6px;
          border: 1px solid currentColor;
          border-radius: 50%;
          opacity: 0.6;
        }

        .stamp-text {
          font-weight: 900;
          font-size: 18px;
          letter-spacing: 2px;
          border: 2px solid currentColor;
          padding: 4px 12px;
          border-radius: 4px;
          transform: rotate(-5deg);
          background: transparent;
          /* 稍微做旧 */
          opacity: 0.9;
        }
      `}</style>
    </>
  );
};