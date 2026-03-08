'use client';

import React, { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  ArrowLeft,
  Save,
  ZoomIn,
  ZoomOut,
  Plus,
  Check,
  FileText,
  Layers,
  Quote,
  Coffee,
  Brain,
  Flame,
  Sparkles,
} from 'lucide-react';

export type EditorMode = 'edit' | 'select-section' | 'select-reference';

interface PdfEditorHeaderProps {
  currentMode: EditorMode;
  scale: number;
  saving: boolean;
  canProceed?: boolean;
  onBack: () => void;
  onNext: () => void;
  onComplete: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onToggleDrawingMode: () => void;
  onSaveAndNext: () => void;
  paperType: 'user' | 'public';
}

const PdfEditorHeader: React.FC<PdfEditorHeaderProps> = ({
  currentMode,
  scale,
  saving,
  canProceed = false,
  onBack,
  onNext,
  onComplete,
  onZoomIn,
  onZoomOut,
  onToggleDrawingMode,
  onSaveAndNext,
  paperType,
}) => {
  // 业务无关、轻量“研究生自嘲”小组件：咖啡因/崩溃值（只影响展示）
  const [caffeine, setCaffeine] = useState(42); // 0-100
  const [burnout, setBurnout] = useState(18); // 0-100

  const clamp = (n: number) => Math.max(0, Math.min(100, n));

  const stepInfo = useMemo(() => {
    switch (currentMode) {
      case 'edit':
        return {
          step: 1,
          title: 'PDF 块整理台',
          icon: FileText,
          description:
            '第 1 步：保留有用的块，删掉没用的。图片划分不准就新增图片块。注意：图片块内部文字需要你手动输入；只有点「下一步」才会保存。',
        };
      case 'select-section':
        return {
          step: 2,
          title: '章节定位器',
          icon: Layers,
          description:
            '第 2 步：选择 section 标题，并选择最后一个 section 的最后一个段落（作为结尾）。',
        };
      case 'select-reference':
        return {
          step: 3,
          title: '参考文献收集器',
          icon: Quote,
          description:
            '第 3 步：选择所有参考文献的 block（需要的话可返回上一步调整）。',
        };
      default:
        return {
          step: 1,
          title: 'PDF 工坊',
          icon: FileText,
          description: '按步骤完成 PDF 块的整理与选择。',
        };
    }
  }, [currentMode]);

  const mood = useMemo(() => {
    if (burnout >= 75) return { text: '灵魂出走中（但还能点下一步）', icon: Flame };
    if (caffeine >= 75) return { text: '咖啡驱动写作模式：开！', icon: Coffee };
    if (caffeine <= 20) return { text: '低电量研究生：请投喂咖啡', icon: Brain };
    return { text: '还行，至少比改格式快乐一点', icon: Sparkles };
  }, [caffeine, burnout]);

  const StepIcon = stepInfo.icon;
  const MoodIcon = mood.icon;
  const paperBadge = paperType === 'user' ? '用户论文' : '公共论文';

  // 拟物按钮样式（无蓝色）
  const skeuoPrimary =
    'relative bg-gradient-to-b from-[#e8d6b3] to-[#c9ad7a] text-[#4a3428] border border-[#b89b6a] ' +
    'shadow-[0_6px_0_#9f8456,0_10px_18px_rgba(0,0,0,0.15)] ' +
    'hover:from-[#eddcc0] hover:to-[#d1b684] ' +
    'active:translate-y-[4px] active:shadow-[0_2px_0_#9f8456,0_6px_10px_rgba(0,0,0,0.12)] ' +
    'disabled:opacity-60 disabled:cursor-not-allowed';

  const skeuoSecondary =
    'relative bg-gradient-to-b from-[#fff7ea] to-[#ead9bf] text-[#4a3428] border border-[#d2bfa1] ' +
    'shadow-[0_5px_0_#c7b08a,0_9px_16px_rgba(0,0,0,0.12)] ' +
    'hover:from-[#fffaf2] hover:to-[#efdfc9] ' +
    'active:translate-y-[3px] active:shadow-[0_2px_0_#c7b08a,0_6px_10px_rgba(0,0,0,0.10)] ' +
    'disabled:opacity-55 disabled:cursor-not-allowed';

  return (
    <div className="border-b bg-[#faf7f0] px-4 py-3">
      <div className="relative overflow-hidden rounded-2xl border bg-gradient-to-b from-[#fffdf7] to-[#f1e7d6] shadow-[0_10px_26px_rgba(0,0,0,0.10)]">
        {/* 顶部皮革条（更矮更干净） */}
        <div className="flex items-center justify-between gap-3 border-b bg-gradient-to-r from-[#4a3428] to-[#3a2a22] px-4 py-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-b from-[#ffffff] to-[#efe6d6] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_6px_14px_rgba(0,0,0,0.18)]">
              <StepIcon className="h-5 w-5 text-[#4a3428]" />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-semibold text-[#fff7ea] drop-shadow">
                  {stepInfo.title}
                </h1>
                <span className="rounded-full border border-white/20 bg-white/10 px-2 py-0.5 text-[11px] text-[#fff7ea]">
                  {paperBadge}
                </span>
                <span className="rounded-full border border-white/20 bg-white/10 px-2 py-0.5 text-[11px] text-[#fff7ea]">
                  Step {stepInfo.step}/3
                </span>
              </div>
              <p className="mt-0.5 line-clamp-1 text-[11px] text-[#f5e7d1]/90">
                {stepInfo.description}
              </p>
            </div>
          </div>

          {/* 右侧：轻量自嘲组件（桌面端） */}
          <div className="hidden md:flex items-center gap-2">
            <div className="flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-2 py-1 text-[#fff7ea] shadow-[inset_0_1px_0_rgba(255,255,255,0.10)]">
              <MoodIcon className="h-4 w-4" />
              <span className="text-[11px] max-w-[220px] truncate">{mood.text}</span>
            </div>

            <div className="flex items-center gap-1 rounded-xl border border-white/20 bg-white/10 px-2 py-1">
              <button
                type="button"
                className="grid h-7 w-7 place-items-center rounded-lg bg-white/15 hover:bg-white/20 text-[#fff7ea] shadow-[0_3px_0_rgba(0,0,0,0.12)] active:translate-y-[1px]"
                onClick={() => {
                  setCaffeine((v) => clamp(v + 12));
                  setBurnout((v) => clamp(v - 6));
                }}
                aria-label="投喂咖啡"
                title="投喂咖啡（仅显示效果）"
              >
                <Coffee className="h-4 w-4" />
              </button>

              <button
                type="button"
                className="grid h-7 w-7 place-items-center rounded-lg bg-white/15 hover:bg-white/20 text-[#fff7ea] shadow-[0_3px_0_rgba(0,0,0,0.12)] active:translate-y-[1px]"
                onClick={() => {
                  setBurnout((v) => clamp(v + 10));
                  setCaffeine((v) => clamp(v - 4));
                }}
                aria-label="看一眼投稿截止"
                title="看一眼投稿截止（仅显示效果）"
              >
                <Flame className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* 内容区（更矮） */}
        <div className="px-4 py-3">
          {/* 移动端自嘲区（更简洁） */}
          <div className="mb-2 flex items-center gap-2 md:hidden text-xs text-[#5b3e2e]">
            <MoodIcon className="h-4 w-4" />
            <span className="truncate">{mood.text}</span>
            <div className="ml-auto flex items-center gap-1">
              <button
                type="button"
                className="grid h-7 w-7 place-items-center rounded-lg border bg-white shadow-[0_3px_0_rgba(0,0,0,0.08)] active:translate-y-[1px]"
                onClick={() => {
                  setCaffeine((v) => clamp(v + 12));
                  setBurnout((v) => clamp(v - 6));
                }}
                aria-label="投喂咖啡"
              >
                <Coffee className="h-4 w-4" />
              </button>
              <button
                type="button"
                className="grid h-7 w-7 place-items-center rounded-lg border bg-white shadow-[0_3px_0_rgba(0,0,0,0.08)] active:translate-y-[1px]"
                onClick={() => {
                  setBurnout((v) => clamp(v + 10));
                  setCaffeine((v) => clamp(v - 4));
                }}
                aria-label="看一眼投稿截止"
              >
                <Flame className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* 小仪表（拟物但克制） */}
          <div className="mb-3 grid grid-cols-2 gap-2">
            <div className="rounded-xl border bg-white/70 px-3 py-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
              <div className="mb-1 flex items-center justify-between text-[11px] text-[#5b3e2e]">
                <span className="flex items-center gap-1">
                  <Coffee className="h-3.5 w-3.5" />
                  咖啡因
                </span>
                <span className="tabular-nums">{caffeine}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full border bg-[#fff] shadow-[inset_0_2px_6px_rgba(0,0,0,0.06)]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#7c5a3a] to-[#c7a36d]"
                  style={{ width: `${caffeine}%` }}
                />
              </div>
            </div>

            <div className="rounded-xl border bg-white/70 px-3 py-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
              <div className="mb-1 flex items-center justify-between text-[11px] text-[#5b3e2e]">
                <span className="flex items-center gap-1">
                  <Flame className="h-3.5 w-3.5" />
                  崩溃值
                </span>
                <span className="tabular-nums">{burnout}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full border bg-[#fff] shadow-[inset_0_2px_6px_rgba(0,0,0,0.06)]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#b45309] to-[#ef4444]"
                  style={{ width: `${burnout}%` }}
                />
              </div>
            </div>
          </div>

          {/* 工具栏（业务不变，按钮拟物化，去蓝色） */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {currentMode === 'edit' && (
                <>
                  <div className="flex items-center gap-1 rounded-xl border bg-white px-2 py-1 shadow-[0_4px_0_rgba(0,0,0,0.06)]">
                    <Button size="sm" variant="outline" onClick={onZoomOut}>
                      <ZoomOut className="h-4 w-4" />
                    </Button>
                    <span className="min-w-14 text-center text-sm font-semibold text-[#5b3e2e] tabular-nums">
                      {Math.round(scale * 100)}%
                    </span>
                    <Button size="sm" variant="outline" onClick={onZoomIn}>
                      <ZoomIn className="h-4 w-4" />
                    </Button>
                  </div>

                  <Button size="sm" variant="outline" onClick={onToggleDrawingMode}>
                    <Plus className="mr-2 h-4 w-4" />
                    新增图片块
                  </Button>
                </>
              )}
            </div>

            <div className="flex items-center gap-2">
              {/* Step 1: 下一步（保存） */}
              {currentMode === 'edit' && (
                <Button
                  size="sm"
                  onClick={onSaveAndNext}
                  disabled={saving}
                  className={skeuoPrimary}
                >
                  <Save className="mr-2 h-4 w-4" />
                  {saving ? '保存中…' : '下一步（保存）'}
                </Button>
              )}

              {/* Step 2: 上一步 / 下一步 */}
              {currentMode === 'select-section' && (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={onBack}
                    className={skeuoSecondary}
                  >
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    上一步
                  </Button>

                  <Button
                    size="sm"
                    onClick={onNext}
                    disabled={!canProceed}
                    className={skeuoPrimary}
                  >
                    下一步
                    <ArrowLeft className="ml-2 h-4 w-4 rotate-180" />
                  </Button>
                </>
              )}

              {/* Step 3: 上一步 / 完成 */}
              {currentMode === 'select-reference' && (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={onBack}
                    className={skeuoSecondary}
                  >
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    上一步
                  </Button>

                  <Button
                    size="sm"
                    onClick={onComplete}
                    disabled={saving || !canProceed}
                    className={skeuoPrimary}
                  >
                    <Check className="mr-2 h-4 w-4" />
                    {saving ? '提交中…' : '完成'}
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PdfEditorHeader;
