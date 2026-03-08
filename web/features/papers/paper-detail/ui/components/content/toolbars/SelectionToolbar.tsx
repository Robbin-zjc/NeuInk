"use client";

import React, { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import {
  Bold,
  Italic,
  Underline,
  Palette,
  Highlighter,
  Eraser
} from 'lucide-react';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';
import { getSelectionInfo, useTextStyleApplication } from './useTextSelection';
import { getHttpClient } from '@/api/httpClient';
import { useAuth } from '@/contexts/AuthContext';

interface SelectionToolbarProps {
  containerRef: React.RefObject<HTMLElement | null>;
  visible?: boolean;
  paperId?: string;
  paperType?: 'user' | 'public';
  onStyleApplied?: () => void;
}

type ToolbarPosition = {
  top: number;
  left: number;
  visible: boolean;
};

type StyleType = 'bold' | 'italic' | 'underline' | 'color' | 'backgroundColor' | 'clear';

const initialPosition: ToolbarPosition = {
  top: 0,
  left: 0,
  visible: false
};

const COLORS = [
  { value: '#000000', label: '黑色' },
  { value: '#EF4444', label: '红色' },
  { value: '#F59E0B', label: '橙色' },
  { value: '#10B981', label: '绿色' },
  { value: '#3B82F6', label: '蓝色' },
  { value: '#8B5CF6', label: '紫色' },
  { value: '#EC4899', label: '粉色' },
];

const BACKGROUND_COLORS = [
  { value: 'transparent', label: '无' },
  { value: '#FEF3C7', label: '黄色' },
  { value: '#DBEAFE', label: '蓝色' },
  { value: '#D1FAE5', label: '绿色' },
  { value: '#FCE7F3', label: '粉色' },
  { value: '#E0E7FF', label: '紫色' },
];

export const SelectionToolbar: React.FC<SelectionToolbarProps> = ({
  containerRef,
  visible,
  paperId,
  paperType,
  onStyleApplied
}) => {
  const [position, setPosition] = useState<ToolbarPosition>(initialPosition);
  const [selectedText, setSelectedText] = useState('');
  const [selectionRange, setSelectionRange] = useState<Range | null>(null);
  const [selectionInfo, setSelectionInfo] = useState<any>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { isApplying, setIsApplying, applyStyle: applyStyleToNodes } = useTextStyleApplication();

  const updateToolbarPosition = useCallback(() => {
    if (!containerRef.current) return;
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0 || selection.isCollapsed) {
      setPosition(prev => ({ ...prev, visible: false }));
      setSelectedText('');
      setSelectionRange(null);
      setSelectionInfo(null);
      return;
    }

    const range = selection.getRangeAt(0);
    const text = range.toString().trim();

    if (!text) {
      setPosition(prev => ({ ...prev, visible: false }));
      setSelectedText('');
      setSelectionRange(null);
      setSelectionInfo(null);
      return;
    }

    // 获取选区信息
    const info = getSelectionInfo(selection);
    if (!info) {
      setPosition(prev => ({ ...prev, visible: false }));
      return;
    }

    const rect = range.getBoundingClientRect();
    const containerRect = containerRef.current.getBoundingClientRect();

    if (!rect || !containerRect) {
      setPosition(prev => ({ ...prev, visible: false }));
      return;
    }

    const top = rect.top - containerRect.top - 50;
    const left = rect.left - containerRect.left + rect.width / 2;

    setPosition({
      top,
      left,
      visible: true
    });
    setSelectedText(text);
    setSelectionRange(range.cloneRange());
    setSelectionInfo(info);
  }, [containerRef]);

  // 应用样式到选中文本
  const applyStyle = useCallback(async (styleType: StyleType, value?: string) => {
    if (!selectedText || !selectionRange || isApplying || !selectionInfo) return;
    if (!paperId || !paperType) {
      toast.error('缺少必要参数');
      return;
    }

    setIsApplying(true);

    try {
      const { blockId, sectionId, startOffset, endOffset } = selectionInfo;

      if (!blockId || !sectionId) {
        toast.error('无法确定选中文本的位置');
        return;
      }

      // 获取当前块的数据
      // 尝试多个可能的查询键
      const queryKeys = [
        ['paper-detail', 'detail', paperId, paperType, user?.id],
        ['paper-detail', 'detail', paperId, paperType],
        ['paper-detail', 'content', paperId, paperType]
      ];

      let currentData: any = null;
      for (const key of queryKeys) {
        currentData = queryClient.getQueryData<any>(key);
        if (currentData) break;
      }

      if (!currentData) {
        toast.error('无法获取当前数据，请刷新页面后重试');
        return;
      }

      // 查找当前块
      const sections = currentData?.data?.sections || currentData?.sections || [];
      const section = sections.find((s: any) => s.id === sectionId);
      if (!section) {
        toast.error('找不到对应的章节');
        return;
      }

      const block = section.blocks?.find((b: any) => b.id === blockId);
      if (!block) {
        toast.error('找不到对应的块');
        return;
      }

      // 获取块的内容节点
      let contentNodes = block.content?.en || block.content || [];

      // 应用样式
      const updatedNodes = applyStyleToNodes(
        contentNodes,
        startOffset,
        endOffset,
        styleType,
        value
      );

      // 准备更新数据
      const updateData: any = {};
      if (block.content?.en !== undefined) {
        updateData.content = { ...block.content, en: updatedNodes };
      } else {
        updateData.content = updatedNodes;
      }

      // 直接调用 API 更新
      const httpClient = getHttpClient();
      const endpoint = paperType === 'public'
        ? `/public-papers/${paperId}/sections/${sectionId}/blocks/${blockId}`
        : `/user-papers/${paperId}/sections/${sectionId}/blocks/${blockId}`;

      await httpClient.put(endpoint, updateData);

      // 手动更新缓存 - 更新所有可能的查询键
      const updateCacheData = (oldData: any) => {
        if (!oldData) return oldData;

        const sections = oldData?.data?.sections || oldData?.sections || [];
        const updatedSections = sections.map((s: any) => {
          if (s.id === sectionId) {
            return {
              ...s,
              blocks: (s.blocks || []).map((b: any) => {
                if (b.id === blockId) {
                  return { ...b, ...updateData };
                }
                return b;
              })
            };
          }
          return s;
        });

        if (oldData.data?.sections) {
          return { ...oldData, data: { ...oldData.data, sections: updatedSections } };
        }
        return { ...oldData, sections: updatedSections };
      };

      // 更新所有可能的查询键
      queryClient.setQueryData(['paper-detail', 'detail', paperId, paperType, user?.id], updateCacheData);
      queryClient.setQueryData(['paper-detail', 'detail', paperId, paperType], updateCacheData);
      queryClient.setQueryData(['paper-detail', 'content', paperId, paperType], updateCacheData);

      // 同时失效相关查询以触发重新获取
      queryClient.invalidateQueries({
        queryKey: ['paper-detail', 'content', paperId, paperType]
      });
      queryClient.invalidateQueries({
        queryKey: ['paper-detail', 'sections', paperId, paperType]
      });

      toast.success('样式应用成功');
      onStyleApplied?.();

      // 清除选区
      window.getSelection()?.removeAllRanges();
      setPosition(prev => ({ ...prev, visible: false }));

    } catch (error) {
      toast.error('应用样式失败');
    } finally {
      setIsApplying(false);
    }
  }, [selectedText, selectionRange, isApplying, selectionInfo, paperId, paperType, queryClient, applyStyleToNodes, onStyleApplied]);

  useEffect(() => {
    let timeoutId: NodeJS.Timeout;

    const handleMouseUp = (e: MouseEvent) => {
      // 如果点击在工具栏上，不隐藏
      if (toolbarRef.current?.contains(e.target as Node)) {
        return;
      }

      // 延迟更新，避免与 block 点击冲突
      timeoutId = setTimeout(() => {
        updateToolbarPosition();
      }, 100);
    };

    const handleKeyUp = () => {
      timeoutId = setTimeout(() => {
        updateToolbarPosition();
      }, 100);
    };

    const handleScroll = () => setPosition(prev => ({ ...prev, visible: false }));

    // 点击其他地方隐藏工具栏
    const handleClickOutside = (e: MouseEvent) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target as Node)) {
        const selection = window.getSelection();
        if (selection && !selection.toString().trim()) {
          setPosition(prev => ({ ...prev, visible: false }));
        }
      }
    };

    const container = containerRef.current;
    container?.addEventListener('mouseup', handleMouseUp);
    container?.addEventListener('keyup', handleKeyUp);
    container?.addEventListener('scroll', handleScroll);
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('resize', handleScroll);

    return () => {
      clearTimeout(timeoutId);
      container?.removeEventListener('mouseup', handleMouseUp);
      container?.removeEventListener('keyup', handleKeyUp);
      container?.removeEventListener('scroll', handleScroll);
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('resize', handleScroll);
    };
  }, [containerRef, updateToolbarPosition]);

  const shouldRender = useMemo(() => visible !== false && position.visible, [visible, position.visible]);

  if (!shouldRender) {
    return null;
  }

  return (
    <div
      ref={toolbarRef}
      className={cn(
        'pointer-events-auto absolute z-50 -translate-x-1/2 rounded-lg border border-border bg-popover/95 shadow-lg backdrop-blur-sm'
      )}
      style={{ top: position.top, left: position.left }}
      onMouseDown={(e) => e.stopPropagation()} // 防止触发 block 点击
    >
      <div className="flex items-center gap-1 p-1">
        <Button
          variant="ghost"
          size="icon"
          className="size-8"
          title="加粗"
          onClick={() => applyStyle('bold')}
          disabled={isApplying}
        >
          <Bold className="size-4" />
        </Button>

        <Button
          variant="ghost"
          size="icon"
          className="size-8"
          title="斜体"
          onClick={() => applyStyle('italic')}
          disabled={isApplying}
        >
          <Italic className="size-4" />
        </Button>

        <Button
          variant="ghost"
          size="icon"
          className="size-8"
          title="下划线"
          onClick={() => applyStyle('underline')}
          disabled={isApplying}
        >
          <Underline className="size-4" />
        </Button>

        <div className="w-px h-6 bg-border mx-1" />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="size-8"
              title="字体颜色"
              disabled={isApplying}
            >
              <Palette className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            {COLORS.map(color => (
              <DropdownMenuItem
                key={color.value}
                onClick={() => applyStyle('color', color.value)}
              >
                <div className="flex items-center gap-2">
                  <div
                    className="w-4 h-4 rounded border"
                    style={{ backgroundColor: color.value }}
                  />
                  <span>{color.label}</span>
                </div>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="size-8"
              title="背景颜色"
              disabled={isApplying}
            >
              <Highlighter className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            {BACKGROUND_COLORS.map(color => (
              <DropdownMenuItem
                key={color.value}
                onClick={() => applyStyle('backgroundColor', color.value)}
              >
                <div className="flex items-center gap-2">
                  <div
                    className="w-4 h-4 rounded border"
                    style={{ backgroundColor: color.value }}
                  />
                  <span>{color.label}</span>
                </div>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <div className="w-px h-6 bg-border mx-1" />

        <Button
          variant="ghost"
          size="icon"
          className="size-8"
          title="清除样式"
          onClick={() => applyStyle('clear')}
          disabled={isApplying}
        >
          <Eraser className="size-4" />
        </Button>
      </div>
    </div>
  );
};
