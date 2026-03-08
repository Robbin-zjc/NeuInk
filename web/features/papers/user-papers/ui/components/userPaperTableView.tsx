'use client';

import React, { useMemo, useState, useEffect } from 'react';
import { UserPaper } from '@/features/papers/shared/domain';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Eye, Heart, Edit, Trash2, Loader2, RefreshCw, FileCheck } from 'lucide-react';
import { useRouter } from 'next/navigation';

export interface UserPaperTableViewProps {
  papers: UserPaper[];
  isLoading?: boolean;
  onViewDetails: (paper: UserPaper) => void;
  onToggleFavorite?: (paper: UserPaper) => void;
  onChangeReadingStatus?: (paper: UserPaper) => void;
  onEdit?: (paper: UserPaper) => void;
  onDelete?: (paper: UserPaper) => void;
  onCheckParseProgress?: (paper: UserPaper) => void;
  checkingProgressPaperId?: string | null; // 正在查询进度的论文ID
}

/** 表格收藏按钮：只做动画表现，不改逻辑 */
function TableFavoriteButton({
  isFavorite,
  disabled,
  onToggle
}: {
  isFavorite: boolean;
  disabled?: boolean;
  onToggle: () => void;
}) {
  const [anim, setAnim] = useState<'fav' | 'unfav' | null>(null);

  // 固定散射角度，避免每次 render 变
  const sparks = useMemo(
    () =>
      Array.from({ length: 8 }).map((_, i) => ({
        a: -70 + i * 40,
        d: 14 + (i % 3) * 6
      })),
    []
  );

  useEffect(() => {
    if (!anim) return;
    const t = setTimeout(() => setAnim(null), 650);
    return () => clearTimeout(t);
  }, [anim]);

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => {
        if (disabled) return;
        setAnim(isFavorite ? 'unfav' : 'fav');
        onToggle();
      }}
      className={[
        'relative inline-flex h-9 w-9 items-center justify-center rounded-lg border',
        'bg-white/70 dark:bg-gray-950/20 shadow-sm',
        'transition active:translate-y-[1px] active:shadow-none',
        disabled ? 'opacity-60 cursor-default' : 'hover:bg-white',
        isFavorite ? 'border-amber-300' : 'border-black/10 dark:border-white/10'
      ].join(' ')}
      title={isFavorite ? '取消收藏' : '添加收藏'}
      aria-label="toggle favorite"
    >
      <Heart
        className={[
          'h-4 w-4 transition-transform duration-300',
          isFavorite ? 'text-amber-700 fill-amber-400' : 'text-gray-600',
          anim === 'fav' ? 't-favPop' : '',
          anim === 'unfav' ? 't-unfavKick' : ''
        ].join(' ')}
      />

      {/* 爆裂动画层 */}
      {anim && (
        <span className="pointer-events-none absolute inset-0">
          {/* 冲击波 */}
          <span className={anim === 'fav' ? 't-ringFav' : 't-ringUnfav'} />
          {/* 星屑 */}
          {sparks.map((s, idx) => (
            <span
              key={idx}
              className={anim === 'fav' ? 't-sparkFav' : 't-sparkUnfav'}
              style={
                {
                  '--a': `${s.a}deg`,
                  '--d': `${s.d}px`
                } as React.CSSProperties
              }
            />
          ))}
          {/* 小闪光 */}
          <span className={anim === 'fav' ? 't-glintFav' : 't-glintUnfav'} />
        </span>
      )}

      <style jsx>{`
        .t-favPop {
          animation: tFavPop 650ms cubic-bezier(0.2, 0.9, 0.2, 1);
        }
        @keyframes tFavPop {
          0% { transform: scale(0.8) rotate(0deg); }
          35% { transform: scale(1.45) rotate(-10deg); }
          70% { transform: scale(0.98) rotate(3deg); }
          100% { transform: scale(1) rotate(0deg); }
        }

        .t-unfavKick {
          animation: tUnfavKick 600ms cubic-bezier(0.2, 0.9, 0.2, 1);
        }
        @keyframes tUnfavKick {
          0% { transform: scale(1); opacity: 1; }
          35% { transform: scale(0.85) rotate(8deg); opacity: 0.6; }
          100% { transform: scale(1) rotate(0deg); opacity: 1; }
        }

        .t-ringFav, .t-ringUnfav {
          position: absolute;
          left: 50%;
          top: 50%;
          width: 10px;
          height: 10px;
          border-radius: 999px;
          transform: translate(-50%, -50%);
          opacity: 0;
        }
        .t-ringFav {
          border: 2px solid rgba(245, 158, 11, 0.55);
          animation: tRing 650ms ease-out;
        }
        .t-ringUnfav {
          border: 2px solid rgba(148, 163, 184, 0.55);
          animation: tRing 600ms ease-out;
        }
        @keyframes tRing {
          0% { opacity: 0; transform: translate(-50%, -50%) scale(0.4); }
          25% { opacity: 1; }
          100% { opacity: 0; transform: translate(-50%, -50%) scale(3.2); }
        }

        .t-sparkFav, .t-sparkUnfav {
          position: absolute;
          left: 50%;
          top: 50%;
          width: 5px;
          height: 5px;
          border-radius: 2px;
          transform: translate(-50%, -50%);
          opacity: 0;
        }
        .t-sparkFav {
          background: rgba(245, 158, 11, 0.8);
          animation: tSpark 650ms ease-out;
        }
        .t-sparkUnfav {
          background: rgba(203, 213, 225, 0.85);
          animation: tSpark 600ms ease-out;
        }
        @keyframes tSpark {
          0% {
            opacity: 0;
            transform: translate(-50%, -50%) rotate(var(--a)) translateX(0px) scale(0.8);
          }
          20% { opacity: 1; }
          100% {
            opacity: 0;
            transform: translate(-50%, -50%) rotate(var(--a)) translateX(var(--d)) scale(0.9);
          }
        }

        .t-glintFav, .t-glintUnfav {
          position: absolute;
          left: 50%;
          top: 50%;
          width: 18px;
          height: 18px;
          transform: translate(-50%, -50%) rotate(15deg);
          border-radius: 6px;
          opacity: 0;
        }
        .t-glintFav {
          background: radial-gradient(circle, rgba(252, 211, 77, 0.7), transparent 62%);
          animation: tGlint 650ms ease-out;
        }
        .t-glintUnfav {
          background: radial-gradient(circle, rgba(203, 213, 225, 0.65), transparent 62%);
          animation: tGlint 600ms ease-out;
        }
        @keyframes tGlint {
          0% { opacity: 0; transform: translate(-50%, -50%) scale(0.6) rotate(15deg); }
          25% { opacity: 1; }
          100% { opacity: 0; transform: translate(-50%, -50%) scale(1.8) rotate(15deg); }
        }
      `}</style>
    </button>
  );
}

export const UserPaperTableView: React.FC<UserPaperTableViewProps> = ({
  papers,
  isLoading = false,
  onViewDetails,
  onToggleFavorite,
  onChangeReadingStatus,
  onEdit,
  onDelete,
  onCheckParseProgress,
  checkingProgressPaperId
}) => {
  const router = useRouter();

  const statusMap = {
    unread: '未读',
    reading: '阅读中',
    finished: '已完成'
  };

  const priorityMap = {
    high: '高',
    medium: '中',
    low: '低'
  };

  const isParsing = (paper: UserPaper) => {
    const status = paper.parse_status?.status;
    return status === 'idle' || status === 'mineru-parsing';
  };

  const isParseFailed = (paper: UserPaper) => {
    return paper.parse_status?.status === 'failed';
  };

  const isAwaitingUser = (paper: UserPaper) => {
    return paper.parse_status?.status === 'parse-review';
  };

  const getParseProgress = (paper: UserPaper) => {
    return paper.parse_status?.progress || 0;
  };

  if (isLoading) {
    return (
      <div className="w-full">
        <div className="relative rounded-2xl border bg-white/70 dark:bg-gray-900/40 overflow-hidden">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-black/8 to-transparent dark:from-white/10" />
          <Table>
            <TableHeader>
              <TableRow className="bg-white/60 dark:bg-white/5">
                <TableHead>标题</TableHead>
                <TableHead>作者</TableHead>
                <TableHead>年份</TableHead>
                <TableHead>标签</TableHead>
                <TableHead>状态</TableHead>
                <TableHead>优先级</TableHead>
                <TableHead>阅读时间</TableHead>
                <TableHead className="text-right">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[1, 2, 3, 4, 5].map((i) => (
                <TableRow key={i} className="hover:bg-transparent">
                  <TableCell><div className="h-4 bg-gray-200 rounded w-3/4 animate-pulse"></div></TableCell>
                  <TableCell><div className="h-4 bg-gray-200 rounded w-1/2 animate-pulse"></div></TableCell>
                  <TableCell><div className="h-4 bg-gray-200 rounded w-16 animate-pulse"></div></TableCell>
                  <TableCell><div className="h-4 bg-gray-200 rounded w-24 animate-pulse"></div></TableCell>
                  <TableCell><div className="h-4 bg-gray-200 rounded w-20 animate-pulse"></div></TableCell>
                  <TableCell><div className="h-4 bg-gray-200 rounded w-16 animate-pulse"></div></TableCell>
                  <TableCell><div className="h-4 bg-gray-200 rounded w-24 animate-pulse"></div></TableCell>
                  <TableCell><div className="h-4 bg-gray-200 rounded w-20 ml-auto animate-pulse"></div></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {/* 夹板“金属夹” */}
          <div className="pointer-events-none absolute left-1/2 top-0 z-10 h-5 w-44 -translate-x-1/2 rounded-b-2xl border border-t-0 bg-gradient-to-b from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-900 shadow-sm" />
          <div className="pointer-events-none absolute left-1/2 top-2 z-10 h-1.5 w-28 -translate-x-1/2 rounded-full bg-black/10 dark:bg-white/10" />
        </div>
      </div>
    );
  }

  if (papers.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500">
        暂无论文数据
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="relative rounded-2xl border bg-white/70 dark:bg-gray-900/40 overflow-hidden shadow-sm">
        {/* 夹板“金属夹” */}
        <div className="pointer-events-none absolute left-1/2 top-0 z-10 h-5 w-44 -translate-x-1/2 rounded-b-2xl border border-t-0 bg-gradient-to-b from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-900 shadow-sm" />
        <div className="pointer-events-none absolute left-1/2 top-2 z-10 h-1.5 w-28 -translate-x-1/2 rounded-full bg-black/10 dark:bg-white/10" />

        {/* 纸张纹理 */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.06] dark:opacity-[0.10]"
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg, rgba(0,0,0,0.30), rgba(0,0,0,0.30) 1px, transparent 1px, transparent 12px)'
          }}
        />

        <Table>
          <TableHeader>
            <TableRow className="bg-white/60 dark:bg-white/5">
              <TableHead className="font-semibold text-gray-800 dark:text-gray-200">标题</TableHead>
              <TableHead className="font-semibold text-gray-800 dark:text-gray-200">作者</TableHead>
              <TableHead className="font-semibold text-gray-800 dark:text-gray-200">年份</TableHead>
              <TableHead className="font-semibold text-gray-800 dark:text-gray-200">标签</TableHead>
              <TableHead className="font-semibold text-gray-800 dark:text-gray-200">状态</TableHead>
              <TableHead className="font-semibold text-gray-800 dark:text-gray-200">优先级</TableHead>
              <TableHead className="font-semibold text-gray-800 dark:text-gray-200">阅读时间</TableHead>
              <TableHead className="text-right font-semibold text-gray-800 dark:text-gray-200">操作</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {papers.map((paper) => {
              const minutes = Math.floor((paper.total_reading_time_sec || 0) / 60);
              const hours = Math.floor(minutes / 60);
              const readingTime = hours > 0 ? `${hours}小时${minutes % 60}分钟` : `${minutes}分钟`;

              const parsing = isParsing(paper);
              const parseFailed = isParseFailed(paper);
              const parseProgress = getParseProgress(paper);
              const awaitingUser = isAwaitingUser(paper);

              return (
                <TableRow
                  key={paper.id}
                  className={[
                    'group',
                    'bg-transparent hover:bg-black/5 dark:hover:bg-white/5',
                    'transition'
                  ].join(' ')}
                >
                  <TableCell className="font-medium max-w-md">
                    <div className="flex items-center gap-2">
                      {/* 小“书签点”提示已收藏（不抢眼，动画在按钮处） */}
                      {paper.is_favorite && (
                        <span className="inline-flex h-2.5 w-2.5 rounded-full bg-amber-400 shadow-sm" />
                      )}
                      <div className="line-clamp-2 text-gray-900 dark:text-gray-100">
                        {paper.metadata.title}
                      </div>
                    </div>

                    {/* 解析完成等待交互 */}
                    {awaitingUser && (
                      <div className="mt-2">
                        <Badge variant="default" className="text-xs bg-green-600 shadow-sm">
                          ✅ 解析完成
                        </Badge>
                        <p className="text-xs text-green-700 dark:text-green-300 mt-1">
                          {paper.parse_status?.status === 'parse-review'
                            ? '点击审核解析结果按钮进入审核页面'
                            : '点击查看解析结果按钮进入交互页面'}
                        </p>
                      </div>
                    )}

                    {/* 解析中 */}
                    {parsing && (
                      <div className="mt-2">
                        <div className="flex items-center gap-2 mb-1">
                          <Loader2 className="h-3 w-3 animate-spin text-blue-600" />
                          <span className="text-xs text-blue-700 dark:text-blue-300">
                            正在解析中…（进度 {parseProgress}%）
                          </span>
                        </div>
                        <p className="text-xs text-blue-700 dark:text-blue-300">
                          请点击“查看进度”按钮查询实时进度
                        </p>
                      </div>
                    )}

                    {/* 解析失败 */}
                    {parseFailed && (
                      <div className="mt-2">
                        <Badge variant="destructive" className="text-xs shadow-sm">解析失败</Badge>
                        {paper.parse_status?.message && (
                          <p className="text-xs text-red-700 dark:text-red-300 mt-1">
                            {paper.parse_status.message}
                          </p>
                        )}
                      </div>
                    )}
                  </TableCell>

                  <TableCell className="text-gray-700 dark:text-gray-200">
                    <div className="line-clamp-1">
                      {(paper.metadata.authors || []).slice(0, 2).map((a) => a.name).join(', ')}
                      {(paper.metadata.authors || []).length > 2 && ' 等'}
                    </div>
                  </TableCell>

                  <TableCell className="text-gray-700 dark:text-gray-200">
                    {paper.metadata.year || '-'}
                  </TableCell>

                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {paper.metadata.tags?.slice(0, 2).map((tag, idx) => (
                        <Badge
                          key={idx}
                          variant="secondary"
                          className="text-xs bg-white/70 border border-black/10 dark:bg-white/5 dark:border-white/10"
                        >
                          {tag}
                        </Badge>
                      ))}
                      {paper.metadata.tags && paper.metadata.tags.length > 2 && (
                        <Badge
                          variant="secondary"
                          className="text-xs bg-white/70 border border-black/10 dark:bg-white/5 dark:border-white/10"
                        >
                          +{paper.metadata.tags.length - 2}
                        </Badge>
                      )}
                    </div>
                  </TableCell>

                  <TableCell>
                    <Badge
                      variant="outline"
                      className={[
                        'bg-white/70 dark:bg-white/5',
                        paper.reading_status === 'reading'
                          ? 'border-blue-500 text-blue-800'
                          : paper.reading_status === 'finished'
                            ? 'border-green-500 text-green-800'
                            : 'border-gray-500 text-gray-700 dark:text-gray-200'
                      ].join(' ')}
                    >
                      {statusMap[paper.reading_status as keyof typeof statusMap]}
                    </Badge>
                  </TableCell>

                  <TableCell>
                    <Badge
                      variant="outline"
                      className={[
                        'bg-white/70 dark:bg-white/5',
                        paper.priority === 'high'
                          ? 'border-red-500 text-red-800'
                          : paper.priority === 'medium'
                            ? 'border-yellow-500 text-yellow-800'
                            : 'border-gray-500 text-gray-700 dark:text-gray-200'
                      ].join(' ')}
                    >
                      {priorityMap[paper.priority as keyof typeof priorityMap]}
                    </Badge>
                  </TableCell>

                  <TableCell className="text-gray-700 dark:text-gray-200">{readingTime}</TableCell>

                  <TableCell className="text-right">
                    <div className="flex gap-1 justify-end">
                      {awaitingUser ? (
                        <>
                          <Button
                            size="sm"
                            variant="default"
                            onClick={() => router.push(`/my-papers/${paper.id}/parse-review`)}
                            title={paper.parse_status?.status === 'parse-review' ? '审核解析结果' : '查看解析结果'}
                            className="shadow-sm active:translate-y-[1px] active:shadow-none"
                          >
                            <FileCheck className="h-4 w-4" />
                          </Button>
                          {onDelete && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => onDelete(paper)}
                              className="text-red-600 hover:text-red-700 hover:bg-red-50/60"
                              title="删除"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </>
                      ) : parsing ? (
                        <>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => onCheckParseProgress?.(paper)}
                            title="查看进度"
                            disabled={checkingProgressPaperId === paper.id}
                            className="hover:bg-black/5 dark:hover:bg-white/10"
                          >
                            {checkingProgressPaperId === paper.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <RefreshCw className="h-4 w-4" />
                            )}
                          </Button>
                          {onDelete && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => onDelete(paper)}
                              className="text-red-600 hover:text-red-700 hover:bg-red-50/60"
                              title="删除"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </>
                      ) : (
                        <>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => onViewDetails(paper)}
                            title="查看详情"
                            className="hover:bg-black/5 dark:hover:bg-white/10"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>

                          {onToggleFavorite && (
                            <TableFavoriteButton
                              isFavorite={!!paper.is_favorite}
                              disabled={!onToggleFavorite}
                              onToggle={() => onToggleFavorite(paper)}
                            />
                          )}

                          {onEdit && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => onEdit(paper)}
                              title="编辑"
                              className="hover:bg-black/5 dark:hover:bg-white/10"
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                          )}

                          {onDelete && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => onDelete(paper)}
                              className="text-red-600 hover:text-red-700 hover:bg-red-50/60"
                              title="删除"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};
