'use client';

import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import {
  PdfBlock,
  PdfTextBlock,
  PdfImageBlock,
  PdfTableBlock,
  PdfEquationBlock,
  PdfCodeBlock,
  PdfListBlock,
  getContentTypeInfo
} from './types';
import { Section } from '@/features/papers/shared/domain/content-types';

interface PdfContentHoverCardProps {
  block: PdfBlock;
  position: { x: number; y: number };
  sections: Section[];
  onAddToSection: (sectionId: string, actionType: string) => void;
  onClose: () => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}

export function PdfContentHoverCard({
  block,
  position,
  sections,
  onAddToSection,
  onClose,
  onMouseEnter,
  onMouseLeave,
}: PdfContentHoverCardProps) {
  const [showSectionSelector, setShowSectionSelector] = useState(false);
  const [selectedAction, setSelectedAction] = useState<string | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  const typeInfo = getContentTypeInfo(block);

  // 动态调整位置以适应实际卡片大小
  useEffect(() => {
    if (cardRef.current && position) {
      const card = cardRef.current;
      const rect = card.getBoundingClientRect();
      
      // 如果卡片超出视窗边界，调整位置
      let adjustedX = position.x;
      let adjustedY = position.y;
      const padding = 16;
      
      // 检查右边界
      if (rect.right > window.innerWidth - padding) {
        adjustedX = window.innerWidth - rect.width - padding;
      }
      
      // 检查下边界
      if (rect.bottom > window.innerHeight - padding) {
        adjustedY = window.innerHeight - rect.height - padding;
      }
      
      // 检查左边界
      if (adjustedX < padding) {
        adjustedX = padding;
      }
      
      // 检查上边界
      if (adjustedY < padding) {
        adjustedY = padding;
      }
      
      // 只有当位置需要调整时才更新
      if (adjustedX !== position.x || adjustedY !== position.y) {
        card.style.left = `${adjustedX}px`;
        card.style.top = `${adjustedY}px`;
      }
    }
  }, [position]);
  
  // 获取可用的操作按钮
  const getAvailableActions = (): Array<{ type: string; label: string }> => {
    const actions: Array<{ type: string; label: string }> = [];
    
    if (block.type === 'text') {
      const textBlock = block as PdfTextBlock;
      if (textBlock.text_level && textBlock.text_level > 0) {
        actions.push({ type: 'section', label: '添加为章节' });
        actions.push({ type: 'heading', label: '添加为标题' });
      } else {
        actions.push({ type: 'paragraph', label: '添加为段落' });
      }
    } else if (block.type === 'equation') {
      actions.push({ type: 'math', label: '添加为公式' });
    } else if (block.type === 'image') {
      actions.push({ type: 'figure', label: '添加为图片' });
    } else if (block.type === 'table') {
      actions.push({ type: 'table', label: '添加为表格' });
    } else if (block.type === 'code') {
      actions.push({ type: 'code', label: '添加为代码' });
    } else if (block.type === 'list') {
      const listBlock = block as PdfListBlock;
      if (listBlock.sub_type === 'ref_text') {
        actions.push({ type: 'ordered-list', label: '添加为有序列表' });
      } else {
        actions.push({ type: 'unordered-list', label: '添加为无序列表' });
      }
    }
    
    return actions;
  };
  
  const actions = getAvailableActions();

  // 处理操作按钮点击
  const handleActionClick = (actionType: string) => {
    if (actionType === 'section') {
      // 直接创建章节，不需要选择
      onAddToSection('', actionType);
    } else {
      // 需要选择章节
      setSelectedAction(actionType);
      setShowSectionSelector(true);
    }
  };

  // 处理章节选择
  const handleSectionSelect = (sectionId: string) => {
    if (selectedAction) {
      onAddToSection(sectionId, selectedAction);
    }
    setShowSectionSelector(false);
    setSelectedAction(null);
  };

  return (
    <motion.div
      ref={cardRef}
      initial={{ opacity: 0, scale: 0.92, y: -8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.92, y: -8 }}
      transition={{
        duration: 0.2,
        ease: [0.4, 0, 0.2, 1] // cubic-bezier for smooth easing
      }}
      className="fixed z-50 bg-white rounded-lg shadow-2xl border border-gray-200 overflow-hidden"
      style={{
        left: position.x,
        top: position.y,
        maxWidth: '300px',
        minWidth: '240px',
        width: '300px',
        maxHeight: '70vh', // 限制最大高度为视窗的70%
        overflowY: 'auto', // 内容过多时允许滚动
      }}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
        {/* 类型标签 */}
        <div className={`${typeInfo.color} text-white px-3 py-1.5 text-xs font-medium`}>
          {typeInfo.label}
        </div>

        {/* 内容预览 */}
        <div className="p-3 max-h-[180px] overflow-y-auto text-sm">
          <ContentPreview block={block} />
        </div>

        {/* 底部信息 */}
        <div className="px-3 py-1.5 bg-gray-50 border-t border-gray-200 text-[11px] text-gray-600">
          <span>页码: {block.page_idx + 1}</span>
          {block.type === 'text' && (block as PdfTextBlock).text_level && (
            <span className="ml-3">级别: H{(block as PdfTextBlock).text_level}</span>
          )}
        </div>

        {/* 操作按钮 */}
        {actions.length > 0 && !showSectionSelector && (
          <div className="p-2 border-t border-gray-200 space-y-1.5">
            {actions.map((action) => (
              <Button
                key={action.type}
                onClick={() => handleActionClick(action.type)}
                className="w-full h-7 text-xs"
                variant="outline"
                size="sm"
              >
                {action.label}
              </Button>
            ))}
          </div>
        )}
        
        {/* 章节选择器 */}
        {showSectionSelector && (
          <div className="p-3 border-t border-gray-200">
            <div className="text-xs font-medium mb-1.5">选择章节:</div>
            {sections.length === 0 ? (
              <div className="text-xs text-gray-500 py-2">
                暂无章节，请先创建章节
              </div>
            ) : (
              <div className="space-y-1 max-h-[120px] overflow-y-auto">
                {sections.map((section) => (
                  <Button
                    key={section.id}
                    onClick={() => handleSectionSelect(section.id)}
                    className="w-full justify-start h-7 text-xs px-2"
                    variant="ghost"
                    size="sm"
                  >
                    {section.number && <span className="mr-1.5 text-[10px]">{section.number}</span>}
                    <span className="truncate">{section.title}</span>
                  </Button>
                ))}
              </div>
            )}
            <Button
              onClick={() => {
                setShowSectionSelector(false);
                setSelectedAction(null);
              }}
              className="w-full mt-2 h-7 text-xs"
              variant="outline"
              size="sm"
            >
              取消
            </Button>
          </div>
        )}
      </motion.div>
  );
}

/**
 * 内容预览组件
 */
function ContentPreview({ block }: { block: PdfBlock }) {
  if (block.type === 'text') {
    const textBlock = block as PdfTextBlock;
    return (
      <div className="prose prose-sm max-w-none">
        <p className="whitespace-pre-wrap text-xs leading-relaxed line-clamp-6">
          {textBlock.text || '(无内容)'}
        </p>
      </div>
    );
  }

  if (block.type === 'equation') {
    const eqBlock = block as PdfEquationBlock;
    return (
      <div className="flex justify-center items-center py-2">
        <code className="text-[11px] bg-gray-100 px-2 py-1 rounded">
          {eqBlock.text}
        </code>
      </div>
    );
  }

  if (block.type === 'image') {
    const imgBlock = block as PdfImageBlock;
    return (
      <div className="space-y-1.5">
        {imgBlock.image_caption && imgBlock.image_caption.length > 0 && (
          <div className="text-xs font-medium line-clamp-2">
            图片说明: {imgBlock.image_caption.join(' ')}
          </div>
        )}
        {imgBlock.image_footnote && imgBlock.image_footnote.length > 0 && (
          <div className="text-[11px] text-gray-600 line-clamp-2">
            脚注: {imgBlock.image_footnote.join(' ')}
          </div>
        )}
        {!imgBlock.image_caption && !imgBlock.image_footnote && (
          <div className="text-xs text-gray-500 text-center py-3">
            (图片内容)
          </div>
        )}
      </div>
    );
  }

  if (block.type === 'table') {
    const tableBlock = block as PdfTableBlock;
    return (
      <div className="space-y-1.5">
        {tableBlock.table_caption && tableBlock.table_caption.length > 0 && (
          <div className="text-xs font-medium line-clamp-2">
            {tableBlock.table_caption.join(' ')}
          </div>
        )}
        {tableBlock.table_body && (
          <div
            className="text-[10px] overflow-x-auto max-h-[100px] overflow-y-auto"
            dangerouslySetInnerHTML={{ __html: tableBlock.table_body }}
          />
        )}
        {tableBlock.table_footnote && tableBlock.table_footnote.length > 0 && (
          <div className="text-[11px] text-gray-600 line-clamp-2">
            {tableBlock.table_footnote.join(' ')}
          </div>
        )}
      </div>
    );
  }

  if (block.type === 'code') {
    const codeBlock = block as PdfCodeBlock;
    return (
      <div className="space-y-1.5">
        {codeBlock.code_caption && codeBlock.code_caption.length > 0 && (
          <div className="text-xs font-medium line-clamp-2">
            {codeBlock.code_caption.join(' ')}
          </div>
        )}
        <pre className="text-[10px] bg-gray-100 p-2 rounded overflow-x-auto max-h-[100px] overflow-y-auto">
          <code>{codeBlock.code_body}</code>
        </pre>
      </div>
    );
  }

  if (block.type === 'list') {
    const listBlock = block as PdfListBlock;
    return (
      <div className="space-y-0.5">
        {listBlock.list_items && listBlock.list_items.length > 0 ? (
          <ul className="text-xs space-y-0.5 list-disc list-inside line-clamp-6">
            {listBlock.list_items.map((item, index) => (
              <li key={index} className="truncate">{item}</li>
            ))}
          </ul>
        ) : (
          <div className="text-xs text-gray-500">(空列表)</div>
        )}
      </div>
    );
  }

  // 丢弃类型的内容
  if ('text' in block) {
    return (
      <div className="text-xs text-gray-600 line-clamp-4">
        {(block as any).text}
      </div>
    );
  }

  return (
    <div className="text-xs text-gray-500">
      (无预览内容)
    </div>
  );
}