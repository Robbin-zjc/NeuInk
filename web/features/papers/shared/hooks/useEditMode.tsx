'use client';

import React, { useState, useCallback } from 'react';
import { toast } from 'sonner';
import { Button } from '../../../../components/ui/button';
import { Trash2 } from 'lucide-react';
import { ContentBlock, DEFAULT_BLOCK_COLORS, DEFAULT_BLOCK_STROKE, getBlockTypeKey } from '../components/PdfRenderer';

interface UseEditModeProps {
  contentList: ContentBlock[];
  onContentListChange: (contentList: ContentBlock[]) => void;
  onAddImageBlock?: (drawingBox: { x0: number; y0: number; x1: number; y1: number }, page: number) => void;
}

interface DrawingState {
  isDrawingMode: boolean;
  currentPageForDrawing: number | null;
  drawStart: { x: number; y: number } | null;
  drawingBox: { x0: number; y0: number; x1: number; y1: number } | null;
}

export const useEditMode = ({
  contentList,
  onContentListChange,
  onAddImageBlock,
}: UseEditModeProps) => {
  const [selectedBlock, setSelectedBlock] = useState<ContentBlock | null>(null);
  const [drawingState, setDrawingState] = useState<DrawingState>({
    isDrawingMode: false,
    currentPageForDrawing: null,
    drawStart: null,
    drawingBox: null,
  });

  // 获取用户友好的块类型标签
  const getBlockTypeLabel = (block: ContentBlock): string => {
    if (block.type === 'text') {
      if (block.text_level === 1) return '一级标题';
      if (block.text_level === 2) return '二级标题';
      return '正文';
    }
    if (block.type === 'list') {
      if (block.sub_type === 'ref_text') return '列表 (引用)';
      return '列表';
    }
    const typeMap: Record<string, string> = {
      image: '图片',
      table: '表格',
      equation: '公式',
      code: '代码',
      discarded: '已忽略',
    };
    return typeMap[block.type] || block.type;
  };

  // 处理Block点击
  const handleBlockClick = useCallback((block: ContentBlock, index: number) => {
    setSelectedBlock(block);
  }, []);

  // 处理Block悬停
  const handleBlockHover = useCallback((block: ContentBlock, index: number) => {
    // 可以在这里添加悬停逻辑
  }, []);

  // 删除Block
  const handleDeleteBlock = useCallback((block: ContentBlock) => {
    const newContentList = contentList.filter((b) => b !== block);
    onContentListChange(newContentList);
    setSelectedBlock(null);
    toast.success('已删除');
  }, [contentList, onContentListChange]);

  // 切换绘制模式
  const toggleDrawingMode = useCallback(() => {
    setDrawingState(prev => ({
      ...prev,
      isDrawingMode: !prev.isDrawingMode,
      drawingBox: null,
      drawStart: null,
      currentPageForDrawing: null,
    }));
    
    if (!drawingState.isDrawingMode) {
      toast.info('请在PDF上绘制矩形来标记图片区域');
    }
  }, [drawingState.isDrawingMode]);

  // SVG鼠标事件处理
  const handleSvgMouseDown = useCallback((x: number, y: number, pageIdx: number) => {
    if (!drawingState.isDrawingMode) return;
    
    setDrawingState(prev => ({
      ...prev,
      drawStart: { x, y },
      currentPageForDrawing: pageIdx,
    }));
  }, [drawingState.isDrawingMode]);

  const handleSvgMouseMove = useCallback((x: number, y: number, pageIdx: number) => {
    if (!drawingState.isDrawingMode || !drawingState.drawStart || drawingState.currentPageForDrawing === null) return;
    
    if (pageIdx !== drawingState.currentPageForDrawing) return;
    
    const x0 = Math.min(drawingState.drawStart.x, x);
    const y0 = Math.min(drawingState.drawStart.y, y);
    const x1 = Math.max(drawingState.drawStart.x, x);
    const y1 = Math.max(drawingState.drawStart.y, y);
    
    setDrawingState(prev => ({
      ...prev,
      drawingBox: { x0, y0, x1, y1 },
    }));
  }, [drawingState.isDrawingMode, drawingState.drawStart, drawingState.currentPageForDrawing]);

  const handleSvgMouseUp = useCallback((pageIdx: number) => {
    if (!drawingState.drawingBox || drawingState.currentPageForDrawing === null) return;
    
    if (pageIdx !== drawingState.currentPageForDrawing) return;
    
    const area = (drawingState.drawingBox.x1 - drawingState.drawingBox.x0) * (drawingState.drawingBox.y1 - drawingState.drawingBox.y0);
    if (area < 10000) {
      toast.error('请绘制更大的区域');
      setDrawingState(prev => ({
        ...prev,
        drawingBox: null,
        drawStart: null,
      }));
      return;
    }
    
    // 调用添加图片块的回调
    if (onAddImageBlock) {
      onAddImageBlock(drawingState.drawingBox, drawingState.currentPageForDrawing);
    }
    
    // 重置绘制状态
    setDrawingState(prev => ({
      ...prev,
      drawingBox: null,
      drawStart: null,
      currentPageForDrawing: null,
      isDrawingMode: false,
    }));
  }, [drawingState.drawingBox, drawingState.currentPageForDrawing, onAddImageBlock]);

  // 渲染Tooltip内容
  const renderTooltipContent = useCallback((block: ContentBlock, index: number) => {
    return (
      <div className="space-y-1">
        <div className="font-semibold">
          <span className="inline-block w-12 text-gray-600">类型：</span>
          <span className="font-mono">{getBlockTypeLabel(block)}</span>
        </div>

        <div>
          <span className="inline-block w-12 text-gray-600">坐标：</span>
          <span className="font-mono">
            [{block.bbox.map((n) => Math.round(n)).join(', ')}]
          </span>
        </div>

        {block.text && (
          <div className="mt-2 pt-2 border-t border-gray-200">
            <div className="font-semibold mb-1 text-gray-700">文字：</div>
            <div className="text-xs text-gray-700 line-clamp-3">{block.text}</div>
          </div>
        )}

        {block.type === 'list' && (block as any).list_items && (
          <div className="mt-2 pt-2 border-t border-gray-200">
            <div className="font-semibold mb-1 text-gray-700">列表项：</div>
            <ul className="text-xs text-gray-700 list-disc list-inside space-y-1">
              {(block as any).list_items.slice(0, 3).map((item: string, i: number) => (
                <li key={i} className="truncate">{item}</li>
              ))}
              {(block as any).list_items.length > 3 && <li className="text-gray-500">...等 {(block as any).list_items.length} 项</li>}
            </ul>
          </div>
        )}

        {(block as any).image_caption && (block as any).image_caption.length > 0 && (
          <div className="mt-2 pt-2 border-t border-gray-200">
            <div className="font-semibold mb-1 text-gray-700">说明：</div>
            <div className="text-xs text-gray-700 line-clamp-2">
              {(block as any).image_caption.join(' ')}
            </div>
          </div>
        )}

        <div className="mt-2 pt-2 border-t border-gray-200 flex gap-2">
          <Button
            size="sm"
            variant="destructive"
            onClick={() => handleDeleteBlock(block)}
            className="text-xs"
          >
            <Trash2 className="h-3 w-3 mr-1" />
            删除
          </Button>
        </div>
      </div>
    );
  }, [handleDeleteBlock]);

  // 渲染额外的SVG元素（绘制框）
  const renderAdditionalSvgElements = useCallback((pageIdx: number) => {
    if (!drawingState.isDrawingMode || !drawingState.drawingBox || drawingState.currentPageForDrawing !== pageIdx) {
      return null;
    }

    return (
      <rect
        x={drawingState.drawingBox.x0}
        y={drawingState.drawingBox.y0}
        width={drawingState.drawingBox.x1 - drawingState.drawingBox.x0}
        height={drawingState.drawingBox.y1 - drawingState.drawingBox.y0}
        fill="rgba(59, 130, 246, 0.3)"
        stroke="rgb(59, 130, 246)"
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
      />
    );
  }, [drawingState.isDrawingMode, drawingState.drawingBox, drawingState.currentPageForDrawing]);

  // 获取Block样式
  const getBlockColor = useCallback((block: ContentBlock, index: number) => {
    const isSelected = selectedBlock === block;
    if (isSelected) {
      return 'rgba(255, 0, 0, 0.4)';
    }
    return DEFAULT_BLOCK_COLORS[getBlockTypeKey(block)] || 'rgba(0,0,0,0.1)';
  }, [selectedBlock]);

  const getBlockStroke = useCallback((block: ContentBlock, index: number) => {
    const isSelected = selectedBlock === block;
    if (isSelected) {
      return 'rgb(255, 0, 0)';
    }
    return DEFAULT_BLOCK_STROKE[getBlockTypeKey(block)] || 'rgba(0,0,0,0.3)';
  }, [selectedBlock]);

  const getBlockStrokeWidth = useCallback((block: ContentBlock, index: number) => {
    const isSelected = selectedBlock === block;
    return isSelected ? 3 : 2;
  }, [selectedBlock]);

  const getCursor = useCallback(() => {
    return drawingState.isDrawingMode ? 'crosshair' : 'default';
  }, [drawingState.isDrawingMode]);

  return {
    // 状态
    selectedBlock,
    isDrawingMode: drawingState.isDrawingMode,
    
    // 操作方法
    toggleDrawingMode,
    setSelectedBlock,
    
    // BlockInteractionHook接口
    getBlockColor,
    getBlockStroke,
    getBlockStrokeWidth,
    onBlockClick: handleBlockClick,
    onBlockHover: handleBlockHover,
    renderTooltipContent,
    renderAdditionalSvgElements,
    getCursor,
    
    // SVG事件处理
    onSvgMouseDown: handleSvgMouseDown,
    onSvgMouseMove: handleSvgMouseMove,
    onSvgMouseUp: handleSvgMouseUp,
  };
};

export type { UseEditModeProps, DrawingState };