"use client";

import React, { useState } from 'react';
import { BaseBlockRendererProps } from './types';
import { BlockWrapper } from './BlockWrapper';
import { InlineRenderer } from '../inline/InlineRenderer';
import { resolveInlineContent, extractNoteProps } from './utils';
import { QuoteEditor } from './editors/QuoteEditor';
import { QuoteBlock } from '@/features/papers/shared/domain';
import { useUpdateBlockMutationWithOptimistic } from '@/features/papers/paper-detail/application/hooks/usePaperDetailMutations';

export const QuoteBlockRenderer: React.FC<BaseBlockRendererProps> = (props) => {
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
    sectionId
  } = props;
  const [isEditing, setIsEditing] = useState(false);
  const quote = block as QuoteBlock;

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

  const handleSave = (data: Partial<QuoteBlock>) => {
    if (updateBlockMutation) {
      updateBlockMutation.mutate(data, {
        onSuccess: () => {
          setIsEditing(false);
        },
        onError: (error) => {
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
      >
        <QuoteEditor
          block={quote}
          onSave={handleSave}
          onCancel={handleCancel}
        />
      </BlockWrapper>
    );
  }

  const { primary, secondary } = resolveInlineContent(quote.content, lang);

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
      {...extractNoteProps(props)}
    >
      <blockquote className="border-l-4 border-muted pl-4 italic text-muted-foreground">
        <InlineRenderer
          content={quote.content}
          lang={lang}
          searchQuery={searchQuery}
          referenceMap={referenceMap}
        />
        {quote.author ? (
          <footer className="mt-2 text-right text-xs text-muted-foreground">
            — {quote.author}
          </footer>
        ) : null}
      </blockquote>
    </BlockWrapper>
  );
};