'use client';

import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogBody,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Loader2, Plus, X, Star } from 'lucide-react';

interface UserPaperInfo {
  reading_status: string;
  is_favorite: boolean;
  priority: string;
  rating?: number;
  custom_tags: string[];
  remarks?: string;
}

interface UserPaperInfoEditorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialData: UserPaperInfo;
  onSave: (data: UserPaperInfo) => Promise<void>;
  submitting?: boolean;
}

/** ✅ 统一风格：简约背景 + 木质按钮（3D）+ 清晰文本 */
const SKEUO_CONTENT_SIMPLE = [
  'w-full sm:max-w-[720px] max-h-[90vh]',
  'rounded-2xl',
  'border border-black/10 dark:border-white/10',
  // 简约浅底（别太极端）
  'bg-[radial-gradient(1200px_600px_at_20%_0%,rgba(255,255,255,0.95),rgba(248,246,240,0.92),rgba(241,238,230,0.90))]',
  'dark:bg-[radial-gradient(1200px_600px_at_20%_0%,rgba(28,28,32,0.98),rgba(18,18,22,0.96),rgba(12,12,14,0.95))]',
  'shadow-[0_26px_80px_-36px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.6)]',
  // ✅ 修复 Select：不要 overflow-hidden（会导致 popper/portal 被裁切或层级怪）
  'overflow-visible',
].join(' ');

const SKEUO_HEADER = [
  'px-8 pt-7 pb-5',
  'border-b border-black/10 dark:border-white/10',
  'bg-[linear-gradient(180deg,rgba(255,255,255,0.70),rgba(255,255,255,0.25))]',
  'dark:bg-[linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.02))]',
].join(' ');

const SKEUO_BODY = ['px-8 py-6 space-y-5', 'text-foreground'].join(' ');

const SKEUO_FOOTER = [
  'px-8 py-4',
  'border-t border-black/10 dark:border-white/10',
  'bg-[linear-gradient(180deg,rgba(255,255,255,0.35),rgba(255,255,255,0.15))]',
  'dark:bg-[linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.02))]',
].join(' ');

/** ✅ 输入/选择框统一：简约且对比清晰 */
const FIELD = [
  'bg-white/70 dark:bg-white/5',
  'border-black/15 dark:border-white/10',
  'text-foreground',
  'placeholder:text-foreground/50',
  'shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]',
].join(' ');

/** ✅ 3D 木质按钮（主按钮） */
const BTN_WOOD = [
  'relative overflow-hidden',
  'rounded-xl',
  'border border-[#6a3d1d]/45 dark:border-white/10',
  'text-[#2a1608] dark:text-[rgba(255,240,220,0.92)]',
  'bg-[linear-gradient(180deg,#d7b57c_0%,#b57f3f_55%,#8f5b2b_100%)]',
  'shadow-[0_12px_22px_-14px_rgba(0,0,0,0.70),inset_0_1px_0_rgba(255,255,255,0.35),inset_0_-10px_18px_rgba(0,0,0,0.22)]',
  'before:pointer-events-none before:absolute before:inset-0',
  'before:bg-[radial-gradient(120%_80%_at_30%_0%,rgba(255,255,255,0.22),transparent_55%),repeating-linear-gradient(135deg,rgba(255,255,255,0.08)_0px,rgba(255,255,255,0.08)_2px,rgba(0,0,0,0.08)_6px,rgba(0,0,0,0.08)_10px)]',
  'hover:brightness-[1.03] active:translate-y-[1px] active:brightness-[0.98]',
  'transition-[transform,filter]',
].join(' ');

/** 次按钮（浅皮革/纸感） */
const BTN_OUTLINE = [
  'rounded-xl',
  'border border-black/15 dark:border-white/10',
  'bg-white/70 dark:bg-white/5',
  'text-foreground',
  'shadow-[0_10px_18px_-14px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.7)]',
  'hover:brightness-[1.02] active:translate-y-[1px]',
  'transition-[transform,filter]',
].join(' ');

export function UserPaperInfoEditorDialog({
  open,
  onOpenChange,
  initialData,
  onSave,
  submitting = false,
}: UserPaperInfoEditorDialogProps) {
  const [formData, setFormData] = useState<UserPaperInfo>(initialData);
  const [newTag, setNewTag] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setFormData(initialData);
      setNewTag('');
    }
  }, [open, initialData]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await onSave(formData);
      onOpenChange(false);
    } catch (error) {
      // 错误处理由外部组件负责
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddTag = () => {
    const t = newTag.trim();
    if (t && !formData.custom_tags.includes(t)) {
      setFormData({ ...formData, custom_tags: [...formData.custom_tags, t] });
      setNewTag('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setFormData({
      ...formData,
      custom_tags: formData.custom_tags.filter((tag) => tag !== tagToRemove),
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddTag();
    }
  };

  const disabled = isSaving || submitting;

  // ✅ 修复 Select 在 Dialog 内"点不开/一闪就关/无法点击"的通用参数
  const selectContentProps = {
    position: 'popper' as const,
    sideOffset: 6,
    className: 'z-[9999]',
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={SKEUO_CONTENT_SIMPLE}>
        {/* Header 固定 */}
        <DialogHeader className={SKEUO_HEADER}>
          <DialogTitle className="text-[18px] font-semibold text-foreground">
            编辑个人论文信息
          </DialogTitle>
        </DialogHeader>

        {/* Body 可滚动 */}
        <DialogBody className={SKEUO_BODY}>
          {/* 阅读状态 */}
          <div className="space-y-2">
            <Label className="text-foreground/80">阅读状态</Label>
            <Select
              value={formData.reading_status}
              onValueChange={(value) =>
                setFormData({ ...formData, reading_status: value })
              }
              disabled={disabled}
            >
              <SelectTrigger className={FIELD}>
                <SelectValue />
              </SelectTrigger>

              <SelectContent {...selectContentProps}>
                <SelectItem value="unread">未读</SelectItem>
                <SelectItem value="reading">阅读中</SelectItem>
                <SelectItem value="finished">已完成</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* 是否收藏 */}
          <div className="space-y-2">
            <Label className="text-foreground/80">收藏状态</Label>
            <Select
              value={formData.is_favorite ? 'true' : 'false'}
              onValueChange={(value) =>
                setFormData({ ...formData, is_favorite: value === 'true' })
              }
              disabled={disabled}
            >
              <SelectTrigger className={FIELD}>
                <SelectValue />
              </SelectTrigger>

              <SelectContent {...selectContentProps}>
                <SelectItem value="true">已收藏</SelectItem>
                <SelectItem value="false">未收藏</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* 优先级 */}
          <div className="space-y-2">
            <Label className="text-foreground/80">优先级</Label>
            <Select
              value={formData.priority}
              onValueChange={(value) => setFormData({ ...formData, priority: value })}
              disabled={disabled}
            >
              <SelectTrigger className={FIELD}>
                <SelectValue />
              </SelectTrigger>

              <SelectContent {...selectContentProps}>
                <SelectItem value="low">低</SelectItem>
                <SelectItem value="medium">中</SelectItem>
                <SelectItem value="high">高</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* 评分 */}
          <div className="space-y-2">
            <Label className="text-foreground/80">评分</Label>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setFormData({ ...formData, rating: star })}
                  disabled={disabled}
                  className={[
                    'rounded-lg p-1.5',
                    'border border-black/10 dark:border-white/10',
                    'bg-white/60 dark:bg-white/5',
                    'shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_8px_14px_-12px_rgba(0,0,0,0.55)]',
                    'hover:brightness-105 active:translate-y-[1px]',
                    'focus:outline-none focus:ring-2 focus:ring-[#b57f3f]/40',
                    'transition-[transform,filter]',
                  ].join(' ')}
                  aria-label={`rate-${star}`}
                >
                  <Star
                    className={`h-6 w-6 ${
                      formData.rating && star <= formData.rating
                        ? 'fill-amber-500 text-amber-500'
                        : 'text-foreground/30'
                    }`}
                  />
                </button>
              ))}

              {formData.rating && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setFormData({ ...formData, rating: undefined })}
                  disabled={disabled}
                  className={BTN_OUTLINE}
                >
                  清除
                </Button>
              )}
            </div>
          </div>

          {/* 自定义标签 */}
          <div className="space-y-2">
            <Label className="text-foreground/80">自定义标签</Label>

            <div className="flex flex-wrap gap-2 mb-2">
              {formData.custom_tags.map((tag) => (
                <Badge
                  key={tag}
                  variant="secondary"
                  className={[
                    'flex items-center gap-1',
                    'bg-white/60 dark:bg-white/5',
                    'border border-black/10 dark:border-white/10',
                    'text-foreground',
                  ].join(' ')}
                >
                  {tag}
                  <button
                    onClick={() => handleRemoveTag(tag)}
                    disabled={disabled}
                    className="ml-1 rounded hover:text-red-500"
                    aria-label={`remove-${tag}`}
                    type="button"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>

            <div className="flex gap-2">
              <Input
                value={newTag}
                onChange={(e) => setNewTag(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="添加新标签..."
                disabled={disabled}
                className={FIELD}
              />
              <Button
                size="sm"
                onClick={handleAddTag}
                disabled={!newTag.trim() || disabled}
                className={BTN_WOOD}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* 备注 */}
          <div className="space-y-2">
            <Label className="text-foreground/80">备注</Label>
            <Textarea
              value={formData.remarks || ''}
              onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
              placeholder="添加个人备注..."
              disabled={disabled}
              className={[
                FIELD,
                'min-h-[120px]',
                'shadow-[inset_0_1px_0_rgba(255,255,255,0.7),inset_0_-8px_18px_rgba(0,0,0,0.06)]',
              ].join(' ')}
            />
          </div>
        </DialogBody>

        {/* Footer 固定 */}
        <DialogFooter className={SKEUO_FOOTER}>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={disabled}
            className={BTN_OUTLINE}
          >
            取消
          </Button>

          <Button onClick={handleSave} disabled={disabled} className={BTN_WOOD}>
            {(isSaving || submitting) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            保存
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
