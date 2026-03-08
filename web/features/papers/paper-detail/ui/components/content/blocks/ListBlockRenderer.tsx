"use client";

import React, { useState } from 'react';
import { BaseBlockRendererProps } from './types';
import { BlockWrapper } from './BlockWrapper';
import { InlineRenderer } from '../inline/InlineRenderer';
import { resolveInlineContent, extractNoteProps } from './utils';
import { cn } from '@/lib/utils';
import { ListEditor } from './editors/ListEditor';
import { OrderedListBlock, UnorderedListBlock } from '@/features/papers/shared/domain';
import { useUpdateBlockMutationWithOptimistic } from '@/features/papers/paper-detail/application/hooks/usePaperDetailMutations';

interface ListBlockRendererProps extends BaseBlockRendererProps {
  ordered: boolean;
}

export const ListBlockRenderer: React.FC<ListBlockRendererProps> = (props) => {
  const {
    block,
    ordered,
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
  const list = block as OrderedListBlock | UnorderedListBlock;
  const ListTag = ordered ? 'ol' : 'ul';
  const start = ordered ? (list as OrderedListBlock).start ?? 1 : undefined;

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

  const handleSave = (data: Partial<OrderedListBlock | UnorderedListBlock>) => {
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
        isClickable={isClickable}
      >
        <ListEditor
          block={list}
          ordered={ordered}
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
      <ListTag
        className={cn('space-y-2 pl-6', ordered ? 'list-decimal' : 'list-disc')}
        {...(ordered ? { start } : {})}
      >
        {list.items?.map((item, index) => (
          <li key={index} className="leading-relaxed">
            <InlineRenderer
              content={item.content}
              lang={lang}
              searchQuery={searchQuery}
              referenceMap={referenceMap}
            />
          </li>
        ))}
      </ListTag>
    </BlockWrapper>
  );
};