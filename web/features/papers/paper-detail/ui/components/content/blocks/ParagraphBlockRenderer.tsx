"use client";

import React, { useState, useMemo } from 'react';
import { BaseBlockRendererProps } from './types';
import { BlockWrapper } from './BlockWrapper';
import { InlineRenderer } from '../inline/InlineRenderer';
import { ParagraphEditor } from './editors/ParagraphEditor';
import { ParagraphBlock } from '@/features/papers/shared/domain';
import { cn } from '@/lib/utils';
import { useUpdateBlockMutationWithOptimistic } from '@/features/papers/paper-detail/application/hooks/usePaperDetailMutations';

export const ParagraphBlockRenderer: React.FC<BaseBlockRendererProps> = ({
  block,
  lang,
  searchQuery,
  isSearchHit,
  isActiveSearchHit,
  referenceMap,
  onEditBlock,
  onMoveBlockUp,
  onMoveBlockDown,
  onCopyBlock,
  onDeleteBlock,
  onAddBlock,
  onTranslateBlock,
  paperId,
  paperType,
  sectionId,
  onBlockClick,
  isSelected,
  hasNote,
  isClickable,
  isTranslating,
  translationResult,
  isActive,
  onEditComplete
}) => {
  const [isEditing, setIsEditing] = useState(false);

  // 使用 isActive 来控制编辑状态（支持外部控制）
  const shouldShowEditor = isActive || isEditing;
  const paragraph = block as ParagraphBlock;
  const alignClass = 'text-left'; // 固定左对齐


  // 如果有翻译结果，使用翻译结果
  const initialContent = useMemo(() => {
    if (translationResult?.zh) {
      return {
        ...paragraph.content,
        zh: translationResult.zh
      };
    }
    return paragraph.content;
  }, [translationResult, paragraph.content]);

  // 创建乐观更新的mutation（仅在有必要的参数时）
  // 注意：Hook必须在组件顶层调用，不能在useMemo内部调用
  const updateBlockMutation = (paperId && paperType && sectionId)
    ? useUpdateBlockMutationWithOptimistic(
        { paperId, paperType },
        sectionId,
        block.id
      )
    : null;

  const handleEdit = () => {
    setIsEditing(true);
    onEditBlock?.(block.id);
  };

  const handleSave = (data: Partial<ParagraphBlock>) => {
    if (updateBlockMutation) {
      // 使用乐观更新 mutation 保存块内容
      updateBlockMutation.mutate(data, {
        onSuccess: () => {
          setIsEditing(false);
          onEditComplete?.();
        },
        onError: () => {
          // 错误时保持编辑状态，让用户重试
        }
      });
    } else {
      // 如果没有 mutation，只关闭编辑界面
      setIsEditing(false);
      onEditComplete?.();
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    onEditComplete?.();
  };

  if (shouldShowEditor) {
    // 如果正在翻译，显示 loading 状态
    if (isTranslating) {
      return (
        <BlockWrapper
          block={block}
          onEditBlock={onEditBlock}
          onMoveBlockUp={onMoveBlockUp}
          onMoveBlockDown={onMoveBlockDown}
          onCopyBlock={onCopyBlock}
          onDeleteBlock={onDeleteBlock}
          onAddBlock={onAddBlock}
          isActive={true}
          isClickable={isClickable}
        >
          <div className="flex items-center justify-center py-8 text-muted-foreground">
            <div className="flex items-center gap-2">
              <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              <span>正在翻译...</span>
            </div>
          </div>
        </BlockWrapper>
      );
    }

    // 创建带翻译结果的块
    const blockWithTranslation = translationResult ? {
      ...paragraph,
      content: initialContent
    } : paragraph;

    return (
      <BlockWrapper
        block={block}
        onEditBlock={onEditBlock}
        onMoveBlockUp={onMoveBlockUp}
        onMoveBlockDown={onMoveBlockDown}
        onCopyBlock={onCopyBlock}
        onDeleteBlock={onDeleteBlock}
        onAddBlock={onAddBlock}
        isActive={true}
        isClickable={isClickable}
      >
        <ParagraphEditor
          block={blockWithTranslation}
          onSave={handleSave}
          onCancel={handleCancel}
          defaultTab={translationResult ? 'zh' : 'en'}
        />
      </BlockWrapper>
    );
  }

  return (
    <BlockWrapper
      block={block}
      isSearchHit={isSearchHit}
      isActiveSearchHit={isActiveSearchHit}
      onEditBlock={handleEdit}
      onMoveBlockUp={onMoveBlockUp}
      onMoveBlockDown={onMoveBlockDown}
      onCopyBlock={onCopyBlock}
      onDeleteBlock={onDeleteBlock}
      onAddBlock={onAddBlock}
      onTranslateBlock={onTranslateBlock}
      onBlockClick={onBlockClick}
      isSelected={isSelected}
      hasNote={hasNote}
      isClickable={isClickable}
    >
      <InlineRenderer
        content={paragraph.content}
        lang={lang}
        searchQuery={searchQuery}
        referenceMap={referenceMap}
        className={cn('space-y-3', alignClass)}
      />
    </BlockWrapper>
  );
};