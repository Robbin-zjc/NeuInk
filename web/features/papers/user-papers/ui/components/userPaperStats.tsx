'use client';

import React from 'react';
import { BookOpen, Heart, CheckCircle, Clock } from 'lucide-react';

export interface UserPaperStatsProps {
  total: number;
  favorites: number;
  finished: number;
  reading: number;
}

function StatPill({
  label,
  value,
  icon: Icon,
  tone
}: {
  label: string;
  value: number;
  icon: React.ElementType;
  tone: 'blue' | 'amber' | 'green' | 'purple';
}) {
  const toneMap: Record<string, string> = {
    blue: 'bg-blue-50 border-blue-200 text-blue-800 dark:bg-blue-950/30 dark:border-blue-900/40 dark:text-blue-200',
    amber: 'bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-950/30 dark:border-amber-900/40 dark:text-amber-200',
    green: 'bg-green-50 border-green-200 text-green-800 dark:bg-green-950/30 dark:border-green-900/40 dark:text-green-200',
    purple: 'bg-purple-50 border-purple-200 text-purple-800 dark:bg-purple-950/30 dark:border-purple-900/40 dark:text-purple-200'
  };

  return (
    <div
      className={[
        'inline-flex items-center gap-2 rounded-full border px-3 py-1.5 shadow-sm',
        'bg-white/60 dark:bg-white/5 backdrop-blur',
        toneMap[tone]
      ].join(' ')}
    >
      {/* 小“压印”圆 */}
      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border bg-white/70 dark:bg-gray-950/20">
        <Icon className="h-4 w-4" />
      </span>

      <div className="leading-none">
        <div className="text-[11px] opacity-80">{label}</div>
      </div>

      {/* 像标签机打出来的数字 */}
      <div className="ml-1 font-mono text-sm font-semibold tracking-tight">
        {value}
      </div>
    </div>
  );
}

export const UserPaperStats: React.FC<UserPaperStatsProps> = ({
  total,
  favorites,
  finished,
  reading
}) => {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* 左侧“纸条标题” */}
      <div className="mr-1 inline-flex items-center gap-2 rounded-xl border bg-white/60 dark:bg-white/5 backdrop-blur px-3 py-1.5 shadow-sm">
        <span className="text-xs text-gray-600 dark:text-gray-300">统计</span>
        <span className="text-[11px] text-gray-500">（研究进度概览）</span>
      </div>

      <StatPill label="总论文" value={total} icon={BookOpen} tone="blue" />
      <StatPill label="收藏" value={favorites} icon={Heart} tone="amber" />
      <StatPill label="已完成" value={finished} icon={CheckCircle} tone="green" />
      <StatPill label="阅读中" value={reading} icon={Clock} tone="purple" />
    </div>
  );
};
