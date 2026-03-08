'use client';

import React from 'react';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { ReadingStatus, Priority } from '@/features/papers/shared/domain';

export interface UserPaperFiltersState {
  startYear?: number;
  endYear?: number;
  tags?: string[];
  readingStatus?: ReadingStatus;
  priority?: Priority;
  isFavorite?: boolean;
}

export interface UserPaperFiltersProps {
  filters: UserPaperFiltersState;
  onFiltersChange: (filters: UserPaperFiltersState) => void;
}

const years = (() => {
  const now = new Date().getFullYear();
  const arr: number[] = [];
  for (let y = now; y >= 1995; y--) arr.push(y);
  return arr;
})();

function Chip({
  active,
  children,
  onClick
}: {
  active?: boolean;
  children: React.ReactNode;
  onClick?: () => void;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={onClick}
      className={cn(
        // chip 形状/尺寸
        'h-auto px-3 py-1.5 rounded-full text-xs border transition shadow-sm',
        'active:translate-y-[1px] active:shadow-none',
        // 贴纸质感底色（默认态）
        'bg-white/80 dark:bg-gray-950/25',
        'shadow-[0_1px_0_rgba(0,0,0,0.05),inset_0_1px_0_rgba(255,255,255,0.4)]',
        // ✅ active 强制覆盖（防止被 Button 的 variant/hover 覆盖成纯白）
        active
          ? '!bg-gray-900 !text-white !border-gray-900 dark:!bg-white dark:!text-gray-900 dark:!border-white'
          : 'text-gray-700 dark:text-gray-200 hover:bg-white/90 dark:hover:bg-gray-950/35'
      )}
    >
      {/* 贴纸“高光” */}
      <span className="pointer-events-none absolute inset-x-1 top-0 h-1.5 rounded-full bg-white/40 opacity-70" />
      {children}
    </Button>
  );
}

export const UserPaperFilters: React.FC<UserPaperFiltersProps> = ({ filters, onFiltersChange }) => {
  return (
    <div className="space-y-4">
      {/* 年份范围：更像“档案范围卡” */}
      <div className="relative rounded-2xl border bg-white/70 dark:bg-gray-950/15 p-3 shadow-sm overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.06] dark:opacity-[0.10]"
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg, rgba(0,0,0,0.30), rgba(0,0,0,0.30) 1px, transparent 1px, transparent 12px)'
          }}
        />
        <div className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-2">年份范围</div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label className="text-xs text-gray-600">起始</Label>
            <Select
              value={filters.startYear ? String(filters.startYear) : 'all'}
              onValueChange={(v) =>
                onFiltersChange({ ...filters, startYear: v === 'all' ? undefined : Number(v) })
              }
            >
              <SelectTrigger className="mt-1 bg-white/80 dark:bg-gray-950/20 shadow-sm">
                <SelectValue placeholder="不限" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">不限</SelectItem>
                {years.map((y) => (
                  <SelectItem key={y} value={String(y)}>
                    {y}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-xs text-gray-600">结束</Label>
            <Select
              value={filters.endYear ? String(filters.endYear) : 'all'}
              onValueChange={(v) =>
                onFiltersChange({ ...filters, endYear: v === 'all' ? undefined : Number(v) })
              }
            >
              <SelectTrigger className="mt-1 bg-white/80 dark:bg-gray-950/20 shadow-sm">
                <SelectValue placeholder="不限" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">不限</SelectItem>
                {years.map((y) => (
                  <SelectItem key={y} value={String(y)}>
                    {y}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <Chip
            onClick={() => {
              const now = new Date().getFullYear();
              onFiltersChange({ ...filters, startYear: now - 1, endYear: now });
            }}
          >
            近 1 年
          </Chip>
          <Chip
            onClick={() => {
              const now = new Date().getFullYear();
              onFiltersChange({ ...filters, startYear: now - 3, endYear: now });
            }}
          >
            近 3 年
          </Chip>
          <Chip
            active={!filters.startYear && !filters.endYear}
            onClick={() => onFiltersChange({ ...filters, startYear: undefined, endYear: undefined })}
          >
            不限
          </Chip>
        </div>
      </div>

      {/* 阅读状态：像“印章选项” */}
      <div className="relative rounded-2xl border bg-white/70 dark:bg-gray-950/15 p-3 shadow-sm overflow-hidden">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-black/8 to-transparent dark:from-white/10" />
        <div className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-2">阅读状态</div>
        <div className="flex flex-wrap gap-2">
          <Chip
            active={!filters.readingStatus}
            onClick={() => onFiltersChange({ ...filters, readingStatus: undefined })}
          >
            全部
          </Chip>
          <Chip
            active={filters.readingStatus === ReadingStatus.UNREAD}
            onClick={() => onFiltersChange({ ...filters, readingStatus: ReadingStatus.UNREAD })}
          >
            未读
          </Chip>
          <Chip
            active={filters.readingStatus === ReadingStatus.READING}
            onClick={() => onFiltersChange({ ...filters, readingStatus: ReadingStatus.READING })}
          >
            在读
          </Chip>
          <Chip
            active={filters.readingStatus === ReadingStatus.FINISHED}
            onClick={() => onFiltersChange({ ...filters, readingStatus: ReadingStatus.FINISHED })}
          >
            已读
          </Chip>
        </div>
      </div>

      {/* 优先级：像“拨片标签” */}
      <div className="relative rounded-2xl border bg-white/70 dark:bg-gray-950/15 p-3 shadow-sm overflow-hidden">
        <div className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-2">优先级</div>
        <div className="flex flex-wrap gap-2">
          <Chip active={!filters.priority} onClick={() => onFiltersChange({ ...filters, priority: undefined })}>
            全部
          </Chip>
          <Chip
            active={filters.priority === Priority.HIGH}
            onClick={() => onFiltersChange({ ...filters, priority: Priority.HIGH })}
          >
            高
          </Chip>
          <Chip
            active={filters.priority === Priority.MEDIUM}
            onClick={() => onFiltersChange({ ...filters, priority: Priority.MEDIUM })}
          >
            中
          </Chip>
          <Chip
            active={filters.priority === Priority.LOW}
            onClick={() => onFiltersChange({ ...filters, priority: Priority.LOW })}
          >
            低
          </Chip>
        </div>
      </div>

      {/* 收藏：像“夹回形针” */}
      <div className="relative rounded-2xl border bg-white/70 dark:bg-gray-950/15 p-3 shadow-sm overflow-hidden">
        <div className="pointer-events-none absolute right-3 top-3 h-6 w-10 rotate-12 rounded-md border bg-white/60 dark:bg-white/5 opacity-70" />
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">只看收藏</div>
            <div className="text-xs text-gray-500">像夹上回形针的论文</div>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="isFavorite"
              checked={filters.isFavorite || false}
              onCheckedChange={(checked) =>
                onFiltersChange({ ...filters, isFavorite: checked as boolean })
              }
            />
            <Label htmlFor="isFavorite" className="text-xs text-gray-700 dark:text-gray-200 cursor-pointer">
              开启
            </Label>
          </div>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="mt-3 w-full justify-center bg-white/70 dark:bg-gray-950/10 border shadow-sm active:translate-y-[1px] active:shadow-none"
          onClick={() =>
            onFiltersChange({
              ...filters,
              startYear: undefined,
              endYear: undefined,
              readingStatus: undefined,
              priority: undefined,
              isFavorite: undefined
            })
          }
        >
          清空筛选
        </Button>
      </div>
    </div>
  );
};
