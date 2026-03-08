'use client';

import React, { useMemo } from 'react';
import { PaperVisibility } from '@/features/papers/shared/domain';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Eraser, Tag, Calendar as CalendarIcon, Filter, Eye } from 'lucide-react';

export interface AdminPaperFiltersState {
  startYear?: number;
  endYear?: number;
  tags?: string[];
  visibility?: PaperVisibility;
  articleType?: string;
  sciQuartile?: string;
  casQuartile?: string;
  ccfRank?: string;
  minImpactFactor?: number;
  maxImpactFactor?: number;
}

export interface AdminPaperFiltersProps {
  filters: AdminPaperFiltersState;
  onFiltersChange: (filters: AdminPaperFiltersState) => void;
}

export const AdminPaperFilters: React.FC<AdminPaperFiltersProps> = ({ filters, onFiltersChange }) => {
  const hasAnyFilter = useMemo(() => {
    return Boolean(
      filters.startYear ||
        filters.endYear ||
        filters.visibility ||
        filters.articleType ||
        filters.sciQuartile ||
        filters.casQuartile ||
        filters.ccfRank ||
        filters.minImpactFactor ||
        filters.maxImpactFactor ||
        (filters.tags && filters.tags.length > 0)
    );
  }, [filters]);

  const parseCommaList = (raw: string) => {
    const arr = raw
      .split(/[,，]/g)
      .map((s) => s.trim())
      .filter(Boolean);
    return arr.length ? Array.from(new Set(arr)) : undefined;
  };

  const tagsText = useMemo(() => (filters.tags && filters.tags.length ? filters.tags.join('，') : ''), [filters.tags]);

  // 年份范围选择
  const currentYear = new Date().getFullYear();
  const yearRange = [currentYear - 30, currentYear];
  const selectedYearRange = [
    filters.startYear || yearRange[0],
    filters.endYear || yearRange[1]
  ];

  const handleYearRangeChange = (value: number[]) => {
    onFiltersChange({
      ...filters,
      startYear: value[0] === yearRange[0] ? undefined : value[0],
      endYear: value[1] === yearRange[1] ? undefined : value[1]
    });
  };

  // 影响因子范围选择
  const impactFactorRange = [0, 20];
  const selectedImpactFactorRange = [
    filters.minImpactFactor || impactFactorRange[0],
    filters.maxImpactFactor || impactFactorRange[1]
  ];

  const handleImpactFactorRangeChange = (value: number[]) => {
    onFiltersChange({
      ...filters,
      minImpactFactor: value[0] === impactFactorRange[0] ? undefined : value[0],
      maxImpactFactor: value[1] === impactFactorRange[1] ? undefined : value[1]
    });
  };

  return (
    <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-white/70 dark:bg-black/25 shadow-sm overflow-hidden">
      {/* 头部 */}
      <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-black/10 dark:border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.85),rgba(255,255,255,0.65))] dark:bg-[linear-gradient(180deg,rgba(255,255,255,0.06),rgba(255,255,255,0.03))]">
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 opacity-70" />
          <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">筛选条件</div>
        </div>

        {hasAnyFilter && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onFiltersChange({})}
            className="gap-2"
          >
            <Eraser className="h-4 w-4" />
            清空
          </Button>
        )}
      </div>

      {/* 筛选内容 */}
      <div className="p-4 space-y-4">
        {/* 可见性 */}
        <div className="rounded-xl border border-black/10 dark:border-white/10 bg-white/70 dark:bg-black/25 p-3 shadow-sm">
          <Label htmlFor="visibility" className="text-sm font-medium flex items-center gap-2">
            <Eye className="h-4 w-4 opacity-75" />
            可见性（管理员）
          </Label>
          <Select
            value={(filters.visibility as any) || 'all'}
            onValueChange={(value) =>
              onFiltersChange({
                ...filters,
                visibility: value === 'all' ? undefined : (value as PaperVisibility)
              })
            }
          >
            <SelectTrigger id="visibility" className="mt-2">
              <SelectValue placeholder="选择可见性" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部</SelectItem>
              <SelectItem value={PaperVisibility.DRAFT}>草稿</SelectItem>
              <SelectItem value={PaperVisibility.PUBLISHED}>已发布</SelectItem>
              <SelectItem value={PaperVisibility.HIDDEN}>隐藏</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* 年份范围 */}
        <div className="rounded-xl border border-black/10 dark:border-white/10 bg-white/70 dark:bg-black/25 p-3 shadow-sm">
          <Label className="text-sm font-medium flex items-center gap-2">
            <CalendarIcon className="h-4 w-4 opacity-75" />
            发表年份: {selectedYearRange[0]} - {selectedYearRange[1]}
          </Label>
          <div className="mt-3 px-2">
            <Slider
              value={selectedYearRange}
              onValueChange={handleYearRangeChange}
              max={yearRange[1]}
              min={yearRange[0]}
              step={1}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>{yearRange[0]}</span>
              <span>{yearRange[1]}</span>
            </div>
          </div>
        </div>

        {/* 影响因子范围 */}
        <div className="rounded-xl border border-black/10 dark:border-white/10 bg-white/70 dark:bg-black/25 p-3 shadow-sm">
          <Label className="text-sm font-medium">
            影响因子: {selectedImpactFactorRange[0]} - {selectedImpactFactorRange[1]}
          </Label>
          <div className="mt-3 px-2">
            <Slider
              value={selectedImpactFactorRange}
              onValueChange={handleImpactFactorRangeChange}
              max={impactFactorRange[1]}
              min={impactFactorRange[0]}
              step={0.1}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>{impactFactorRange[0]}</span>
              <span>{impactFactorRange[1]}</span>
            </div>
          </div>
        </div>

        {/* 论文类型和分区 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="rounded-xl border border-black/10 dark:border-white/10 bg-white/70 dark:bg-black/25 p-3 shadow-sm">
            <Label htmlFor="articleType" className="text-sm font-medium">
              论文类型
            </Label>
            <Select
              value={filters.articleType || 'all'}
              onValueChange={(v) => onFiltersChange({ ...filters, articleType: v === 'all' ? undefined : v })}
            >
              <SelectTrigger id="articleType" className="mt-2">
                <SelectValue placeholder="选择类型" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部</SelectItem>
                <SelectItem value="journal">期刊论文</SelectItem>
                <SelectItem value="conference">会议论文</SelectItem>
                <SelectItem value="preprint">预印本</SelectItem>
                <SelectItem value="book">书籍</SelectItem>
                <SelectItem value="thesis">学位论文</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="rounded-xl border border-black/10 dark:border-white/10 bg-white/70 dark:bg-black/25 p-3 shadow-sm">
            <Label htmlFor="ccfRank" className="text-sm font-medium">
              CCF 等级
            </Label>
            <Select
              value={filters.ccfRank || 'all'}
              onValueChange={(v) => onFiltersChange({ ...filters, ccfRank: v === 'all' ? undefined : v })}
            >
              <SelectTrigger id="ccfRank" className="mt-2">
                <SelectValue placeholder="选择等级" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部</SelectItem>
                <SelectItem value="A">A</SelectItem>
                <SelectItem value="B">B</SelectItem>
                <SelectItem value="C">C</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* 分区选择 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="rounded-xl border border-black/10 dark:border-white/10 bg-white/70 dark:bg-black/25 p-3 shadow-sm">
            <Label htmlFor="sciQuartile" className="text-sm font-medium">
              SCI 分区
            </Label>
            <Select
              value={filters.sciQuartile || 'all'}
              onValueChange={(v) => onFiltersChange({ ...filters, sciQuartile: v === 'all' ? undefined : v })}
            >
              <SelectTrigger id="sciQuartile" className="mt-2">
                <SelectValue placeholder="选择分区" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部</SelectItem>
                <SelectItem value="Q1">Q1</SelectItem>
                <SelectItem value="Q2">Q2</SelectItem>
                <SelectItem value="Q3">Q3</SelectItem>
                <SelectItem value="Q4">Q4</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="rounded-xl border border-black/10 dark:border-white/10 bg-white/70 dark:bg-black/25 p-3 shadow-sm">
            <Label htmlFor="casQuartile" className="text-sm font-medium">
              中科院分区
            </Label>
            <Select
              value={filters.casQuartile || 'all'}
              onValueChange={(v) => onFiltersChange({ ...filters, casQuartile: v === 'all' ? undefined : v })}
            >
              <SelectTrigger id="casQuartile" className="mt-2">
                <SelectValue placeholder="选择分区" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部</SelectItem>
                <SelectItem value="1区">1区</SelectItem>
                <SelectItem value="2区">2区</SelectItem>
                <SelectItem value="3区">3区</SelectItem>
                <SelectItem value="4区">4区</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* 标签 */}
        <div className="rounded-xl border border-black/10 dark:border-white/10 bg-white/70 dark:bg-black/25 p-3 shadow-sm">
          <Label htmlFor="tags" className="text-sm font-medium flex items-center gap-2">
            <Tag className="h-4 w-4 opacity-75" />
            标签（可选，逗号分隔）
          </Label>
          <Input
            id="tags"
            className="mt-2"
            placeholder="例如: LLM, RAG, Alignment"
            value={tagsText}
            onChange={(e) => onFiltersChange({ ...filters, tags: parseCommaList(e.target.value) })}
          />
          <div className="mt-2 text-xs text-gray-600 dark:text-gray-300">
            输入后会自动拆分为数组，用于 filters.tags
          </div>
        </div>
      </div>
    </div>
  );
};
