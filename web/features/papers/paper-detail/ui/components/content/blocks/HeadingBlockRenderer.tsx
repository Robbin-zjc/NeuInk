"use client";

import React, { useState } from 'react';
import { BaseBlockRendererProps } from './types';
import { BlockWrapper } from './BlockWrapper';
import { InlineRenderer } from '../inline/InlineRenderer';
import { resolveInlineContent, extractNoteProps } from './utils';
import { cn } from '@/lib/utils';
import { HeadingEditor } from './editors/HeadingEditor';
import { HeadingBlock } from '@/features/papers/shared/domain';
import { useUpdateBlockMutationWithOptimistic } from '@/features/papers/paper-detail/application/hooks/usePaperDetailMutations';

export const HeadingBlockRenderer: React.FC<BaseBlockRendererProps> = (props) => {
  const {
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
    paperId,
    paperType,
    sectionId,
    isClickable
  } = props;
  const [isEditing, setIsEditing] = useState(false);
  const heading = block as HeadingBlock;
  const level = Math.min(Math.max(heading.level || 1, 1), 6);
  const Tag = `h${level}` as 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
  const { primary, secondary } = resolveInlineContent(heading.content, lang);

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

  const handleSave = (data: Partial<HeadingBlock>) => {
    if (updateBlockMutation) {
      updateBlockMutation.mutate(data, {
        onSuccess: () => {
          setIsEditing(false);
        },
        onError: (error) => {
          // 标题编辑失败
        }
      });
    } else {
      setIsEditing(false);
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
  };

  if (isEditing) {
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
        <HeadingEditor
          block={heading}
          onSave={handleSave}
          onCancel={handleCancel}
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
      isClickable={isClickable}
      {...extractNoteProps(props)}
    >
      <Tag
        className={cn(
          'font-semibold tracking-tight text-foreground',
          [
            'text-3xl',
            'text-2xl',
            'text-xl',
            'text-lg',
            'text-base',
            'text-base'
          ][level - 1]
        )}
      >
        {heading.number ? <span className="mr-2 text-muted-foreground">{heading.number}</span> : null}
        {primary?.length ? (
          <InlineRenderer
            content={primary}
            lang={lang}
            searchQuery={searchQuery}
            referenceMap={referenceMap}
          />
        ) : (
          <span className="text-sm text-muted-foreground">
            暂无内容
          </span>
        )}
        {lang === 'bilingual' && secondary?.length ? (
          <span className="ml-2 text-muted-foreground" style={{ fontSize: '0.85em' }}>
            (<InlineRenderer
              content={secondary}
              lang="zh"
              searchQuery={searchQuery}
              referenceMap={referenceMap}
            />)
          </span>
        ) : null}
      </Tag>
    </BlockWrapper>
  );
};