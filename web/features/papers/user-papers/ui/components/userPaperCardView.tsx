'use client';

import React, { useMemo } from 'react';
import { UserPaper } from '@/features/papers/shared/domain';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Eye, Heart, Edit, Trash2, Loader2, RefreshCw, FileCheck } from 'lucide-react';
import { useRouter } from 'next/navigation';

export interface UserPaperCardViewProps {
  papers: UserPaper[];
  isLoading?: boolean;
  onViewDetails: (paper: UserPaper) => void;
  onToggleFavorite?: (paper: UserPaper) => void;
  onChangeReadingStatus?: (paper: UserPaper) => void;
  onEdit?: (paper: UserPaper) => void;
  onDelete?: (paper: UserPaper) => void;
  onCheckParseProgress?: (paper: UserPaper) => void;
  checkingProgressPaperId?: string | null;
}

const statusMap = {
  unread: '未读',
  reading: '阅读中',
  finished: '已完成'
} as const;

const priorityMap = {
  high: '高优先',
  medium: '中优先',
  low: '低优先'
} as const;

function formatMinutes(sec?: number) {
  const s = sec ?? 0;
  return `${Math.max(0, Math.floor(s / 60))}分钟`;
}

function formatDateCN(iso?: string | null) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString('zh-CN');
  } catch {
    return '—';
  }
}

export const UserPaperCardView: React.FC<UserPaperCardViewProps> = ({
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
  const skeletons = useMemo(() => Array.from({ length: 9 }, (_, i) => i), []);

  const isAwaitingUser = (paper: UserPaper) => paper.parse_status?.status === 'parse-review';
  const isParsing = (paper: UserPaper) => {
    const status = paper.parse_status?.status;
    return status === 'idle' || status === 'mineru-parsing' || status === 'pending' || status === 'running';
  };
  const isParseFailed = (paper: UserPaper) => paper.parse_status?.status === 'failed';

  const ribbon = (paper: UserPaper) => {
    const awaiting = isAwaitingUser(paper);
    const parsing = isParsing(paper);
    const failed = isParseFailed(paper);

    if (awaiting) return { text: '待审核', cls: 'bg-amber-600 text-white' };
    if (failed) return { text: '解析失败', cls: 'bg-red-600 text-white' };
    if (parsing) return { text: '解析中', cls: 'bg-blue-600 text-white' };
    return null;
  };

  const statusBadgeClass = (readingStatus?: string) => {
    if (readingStatus === 'reading') return 'border-blue-500 text-blue-800 bg-blue-50/80 dark:bg-blue-950/30';
    if (readingStatus === 'finished') return 'border-green-500 text-green-800 bg-green-50/80 dark:bg-green-950/30';
    return 'border-gray-500 text-gray-700 bg-gray-50/80 dark:bg-white/5';
  };

  const priorityBadgeClass = (priority?: string) => {
    if (priority === 'high') return 'border-red-500 text-red-800 bg-red-50/80 dark:bg-red-950/30';
    if (priority === 'medium') return 'border-yellow-500 text-yellow-800 bg-yellow-50/80 dark:bg-yellow-950/30';
    return 'border-gray-500 text-gray-700 bg-gray-50/80 dark:bg-white/5';
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {skeletons.map((i) => (
          <div
            key={i}
            className="relative rounded-2xl border bg-white/80 dark:bg-gray-900/70 p-4 shadow-sm overflow-hidden"
          >
            <div
              className="absolute inset-0 opacity-[0.06] dark:opacity-[0.12] pointer-events-none"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(0deg, rgba(0,0,0,0.45), rgba(0,0,0,0.45) 1px, transparent 1px, transparent 7px)'
              }}
            />
            <div className="pointer-events-none absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-black/10 to-transparent dark:from-white/10" />
            <div className="animate-pulse space-y-3">
              <div className="h-5 w-4/5 rounded bg-gray-200 dark:bg-gray-700" />
              <div className="h-4 w-2/3 rounded bg-gray-200 dark:bg-gray-700" />
              <div className="flex gap-2">
                <div className="h-6 w-16 rounded bg-gray-200 dark:bg-gray-700" />
                <div className="h-6 w-20 rounded bg-gray-200 dark:bg-gray-700" />
                <div className="h-6 w-20 rounded bg-gray-200 dark:bg-gray-700" />
              </div>
              <div className="h-16 rounded bg-gray-200 dark:bg-gray-700" />
              <div className="h-9 rounded bg-gray-200 dark:bg-gray-700" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!papers?.length) {
    return (
      <div className="text-center py-14 text-gray-500">
        <div className="text-5xl mb-3">🗂️</div>
        <div className="text-lg font-medium text-gray-700 dark:text-gray-300">你的研究桌还是空的</div>
        <div className="text-sm mt-1">创建论文后，会以「研究卡片」的方式展示进度与痕迹</div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      {papers.map((paper) => {
        const r = ribbon(paper);
        const awaiting = isAwaitingUser(paper);
        const parsing = isParsing(paper);
        const failed = isParseFailed(paper);

        const authors =
          paper.metadata.authors?.slice(0, 3).map((a) => a.name).join(', ') +
          ((paper.metadata.authors?.length ?? 0) > 3 ? ' 等' : '');

        const tags = paper.metadata.tags ?? [];
        const year = paper.metadata.year;

        const fav = !!paper.is_favorite;

        return (
          <div
            key={paper.id}
            className={[
              'group relative rounded-2xl border shadow-sm transition-all overflow-hidden',
              'bg-gradient-to-b from-[#fffaf2] to-[#f4ede1] dark:from-gray-900 dark:to-gray-900',
              'hover:shadow-lg hover:-translate-y-[1px]',
              failed ? 'border-red-200 dark:border-red-900/40' : 'border-black/10 dark:border-white/10',
              awaiting ? 'ring-1 ring-amber-300/40' : ''
            ].join(' ')}
          >
            {/* 牛皮纸细纹 */}
            <div
              className="absolute inset-0 opacity-[0.10] dark:opacity-[0.10] pointer-events-none"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(0deg, rgba(0,0,0,0.25), rgba(0,0,0,0.25) 1px, transparent 1px, transparent 11px)'
              }}
            />
            {/* 档案袋“袋口” */}
            <div className="pointer-events-none absolute inset-x-0 top-0 h-14">
              <div className="absolute inset-0 bg-gradient-to-b from-black/10 to-transparent dark:from-white/10" />
              <div className="absolute left-10 top-3 h-3 w-16 rounded-t-xl border border-b-0 bg-white/70 dark:bg-gray-900/60" />
            </div>

            {/* 叠纸+轻微歪斜 */}
            <div className="pointer-events-none absolute -bottom-1 -right-1 -z-[1] h-full w-full rounded-2xl border bg-white/50 dark:bg-gray-900/50 opacity-40 rotate-[0.25deg]" />
            <div className="pointer-events-none absolute -inset-[2px] -z-[1] rounded-2xl bg-black/5 dark:bg-white/5 blur-[0.3px] opacity-60" />

            {/* 右上角丝带（解析状态） */}
            {r && (
              <div className="absolute top-3 right-3 z-10">
                <div className={`relative px-2.5 py-1 text-xs rounded-md shadow-sm ${r.cls}`}>
                  <span className="pointer-events-none absolute -left-2 top-1/2 -translate-y-1/2 h-2 w-2 rotate-45 bg-black/15 opacity-60" />
                  {r.text}
                </div>
              </div>
            )}

            {/* ✅ 收藏：更明显的“插书签/拔书签”动画（纯样式，无额外状态） */}
            <button
              type="button"
              onClick={() => onToggleFavorite?.(paper)}
              className={[
                'absolute -top-1 left-5 z-20',
                'transition-transform duration-200',
                onToggleFavorite ? 'hover:translate-y-[1px]' : 'opacity-60 cursor-default'
              ].join(' ')}
              disabled={!onToggleFavorite}
              aria-label="toggle favorite"
              title={fav ? '取消收藏' : '收藏'}
            >
              {/* 书签本体 */}
              <div
                className={[
                  'relative h-14 w-10 rounded-b-lg border shadow-sm overflow-hidden',
                  'backdrop-blur',
                  'transition-all duration-500 ease-[cubic-bezier(.22,1,.36,1)]',
                  // 未收藏：浅灰纸夹；收藏：琥珀丝带更醒目
                  fav
                    ? 'bg-gradient-to-b from-amber-200 to-amber-500 border-amber-300 shadow-[0_10px_22px_rgba(217,119,6,0.25)]'
                    : 'bg-white/75 dark:bg-gray-950/30 border-black/10 dark:border-white/10'
                ].join(' ')}
              >
                {/* “插入/拔出”动效：通过 translateY + 高光变化表现 */}
                <div
                  className={[
                    'absolute inset-0 transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)]',
                    fav ? 'translate-y-0' : '-translate-y-3'
                  ].join(' ')}
                >
                  {/* 高光带 */}
                  <div className="pointer-events-none absolute -left-4 top-1 h-10 w-16 rotate-12 bg-white/40 opacity-70" />
                </div>

                {/* 底部 V 口 */}
                <div
                  className={[
                    'absolute left-1/2 bottom-0 -translate-x-1/2 translate-y-[42%] h-5 w-5 rotate-45',
                    'border-b border-r transition-all duration-500 ease-[cubic-bezier(.22,1,.36,1)]',
                    fav
                      ? 'bg-amber-400 border-amber-300'
                      : 'bg-white/75 border-black/10 dark:bg-gray-950/30 dark:border-white/10'
                  ].join(' ')}
                />

                {/* 心形图标：收藏时“砰一下 + 呼吸”，取消时回弹 */}
                <div className="absolute inset-0 flex items-center justify-center pt-2">
                  <Heart
                    className={[
                      'h-4 w-4 transition-all duration-500 ease-[cubic-bezier(.22,1,.36,1)]',
                      fav
                        ? 'text-amber-900 fill-amber-100 scale-[1.18] rotate-[-6deg]'
                        : 'text-gray-600 scale-100 rotate-0'
                    ].join(' ')}
                  />
                </div>

                {/* ✅ 收藏爆闪/星点（只用 CSS：利用 scale/opacity 做瞬间强调） */}
                <div
                  className={[
                    'pointer-events-none absolute inset-0',
                    'transition-opacity duration-500',
                    fav ? 'opacity-100' : 'opacity-0'
                  ].join(' ')}
                >
                  <span className="absolute right-1 top-2 h-1.5 w-1.5 rounded-full bg-white/80 shadow-sm animate-[favPop_600ms_ease-out_1]" />
                  <span className="absolute right-3 top-4 h-1 w-1 rounded-full bg-white/70 shadow-sm animate-[favPop2_700ms_ease-out_1]" />
                </div>
              </div>

              {/* ✅ 注入局部 keyframes（不需要 global.css） */}
              <style jsx>{`
                @keyframes favPop {
                  0% {
                    transform: scale(0.2);
                    opacity: 0;
                  }
                  40% {
                    transform: scale(1.25);
                    opacity: 1;
                  }
                  100% {
                    transform: scale(0.9);
                    opacity: 0;
                  }
                }
                @keyframes favPop2 {
                  0% {
                    transform: scale(0.2) translateY(4px);
                    opacity: 0;
                  }
                  50% {
                    transform: scale(1.2) translateY(-2px);
                    opacity: 1;
                  }
                  100% {
                    transform: scale(0.9) translateY(-6px);
                    opacity: 0;
                  }
                }
              `}</style>
            </button>

            {/* 索引卡（可“抽出”） */}
            <div className="pt-12 px-4">
              <div
                className={[
                  'relative rounded-xl border bg-white/85 dark:bg-gray-950/25 shadow-sm',
                  'transition-transform duration-200',
                  'group-hover:-translate-y-[1px]'
                ].join(' ')}
              >
                {/* 索引卡“打孔” */}
                <div className="pointer-events-none absolute left-3 top-3 flex gap-1.5 opacity-60">
                  <span className="h-2 w-2 rounded-full border bg-white/80 dark:bg-gray-900/60" />
                  <span className="h-2 w-2 rounded-full border bg-white/80 dark:bg-gray-900/60" />
                  <span className="h-2 w-2 rounded-full border bg-white/80 dark:bg-gray-900/60" />
                </div>

                <div className="px-3 py-3 pt-5">
                  <div className="text-[15px] font-semibold leading-snug text-gray-900 dark:text-gray-100 line-clamp-2">
                    {paper.metadata.title}
                  </div>
                  <div className="text-xs mt-1 text-gray-600 dark:text-gray-300 line-clamp-1">
                    {authors || '—'}
                  </div>
                </div>
              </div>

              {/* 关键标签 */}
              <div className="mt-3 flex flex-wrap gap-2">
                {year && (
                  <Badge variant="secondary" className="bg-white/70 border border-black/10 dark:border-white/10">
                    {year}
                  </Badge>
                )}

                <Badge
                  variant="outline"
                  className={[
                    statusBadgeClass(paper.reading_status),
                    'shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]'
                  ].join(' ')}
                >
                  {statusMap[(paper.reading_status as keyof typeof statusMap) ?? 'unread']}
                </Badge>

                <Badge
                  variant="outline"
                  className={[
                    priorityBadgeClass(paper.priority),
                    'shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]'
                  ].join(' ')}
                >
                  {priorityMap[(paper.priority as keyof typeof priorityMap) ?? 'low']}
                </Badge>
              </div>

              {/* 登记信息 */}
              <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
                <div className="rounded-lg border bg-white/70 dark:bg-gray-950/20 px-3 py-2 shadow-sm">
                  <div className="text-xs text-gray-500">阅读时间</div>
                  <div className="font-medium text-gray-900 dark:text-gray-100">
                    {formatMinutes(paper.total_reading_time_sec)}
                  </div>
                </div>

                <div className="rounded-lg border bg-white/70 dark:bg-gray-950/20 px-3 py-2 shadow-sm">
                  <div className="text-xs text-gray-500">最后阅读</div>
                  <div className="font-medium text-gray-900 dark:text-gray-100">
                    {formatDateCN(paper.last_read_time)}
                  </div>
                </div>
              </div>

              {/* 标签 */}
              {tags.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {tags.slice(0, 4).map((tag, idx) => (
                    <Badge
                      key={idx}
                      variant="secondary"
                      className="text-xs bg-white/70 border border-black/10 dark:border-white/10"
                    >
                      #{tag}
                    </Badge>
                  ))}
                  {tags.length > 4 && (
                    <Badge
                      variant="secondary"
                      className="text-xs bg-white/70 border border-black/10 dark:border-white/10"
                    >
                      +{tags.length - 4}
                    </Badge>
                  )}
                </div>
              )}
            </div>

            {/* 操作区 */}
            <div className="mt-4 px-4 pb-4">
              {awaiting ? (
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={() => router.push(`/my-papers/${paper.id}/parse-review`)}
                    className="flex-1 active:translate-y-[1px] active:shadow-none"
                  >
                    <FileCheck className="h-4 w-4 mr-2" />
                    审核解析结果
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
                </div>
              ) : parsing ? (
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onCheckParseProgress?.(paper)}
                    className="flex-1 bg-white/70 dark:bg-gray-950/20 active:translate-y-[1px] active:shadow-none"
                    disabled={checkingProgressPaperId === paper.id}
                  >
                    {checkingProgressPaperId === paper.id ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        查询中…
                      </>
                    ) : (
                      <>
                        <RefreshCw className="h-4 w-4 mr-2" />
                        查看解析进度
                      </>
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
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onViewDetails(paper)}
                    className="flex-1 bg-white/75 dark:bg-gray-950/20 active:translate-y-[1px] active:shadow-none"
                  >
                    <Eye className="h-4 w-4 mr-2" />
                    打开研究卡
                  </Button>

                  <div className="flex gap-1 opacity-70 group-hover:opacity-100 transition">
                    {onChangeReadingStatus && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => onChangeReadingStatus(paper)}
                        title="更改阅读状态"
                        className="hover:bg-black/5 dark:hover:bg-white/10"
                      >
                        <span className="text-xs font-medium">状态</span>
                      </Button>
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
                  </div>
                </div>
              )}

              {/* 失败提示 */}
              {failed && paper.parse_status?.message && (
                <div className="mt-3 relative rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 shadow-sm overflow-hidden">
                  <div className="pointer-events-none absolute -left-8 top-0 h-full w-16 rotate-12 bg-white/60 opacity-50" />
                  {paper.parse_status.message}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
