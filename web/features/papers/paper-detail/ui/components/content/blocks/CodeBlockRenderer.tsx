"use client";

import React, { useState } from 'react';
import { BaseBlockRendererProps } from './types';
import { BlockWrapper } from './BlockWrapper';
import { CodeEditor } from './editors/CodeEditor';
import { extractNoteProps } from './utils';
import { CodeBlock } from '@/features/papers/shared/domain';
import { useUpdateBlockMutationWithOptimistic } from '@/features/papers/paper-detail/application/hooks/usePaperDetailMutations';

export const CodeBlockRenderer: React.FC<BaseBlockRendererProps> = (props) => {
  const {
    block,
    isSearchHit,
    isActiveSearchHit,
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
  const code = block as CodeBlock;
  const lines = code.code?.split('\n') ?? [];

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

  const handleSave = (data: Partial<CodeBlock>) => {
    if (updateBlockMutation) {
      updateBlockMutation.mutate(data, {
        onSuccess: () => {
          setIsEditing(false);
        },
        onError: (error) => {
          // 代码编辑失败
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
        <CodeEditor
          block={code}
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
      <div className="overflow-hidden rounded-lg border bg-muted/40">
        <div className="flex items-center justify-between border-b bg-muted px-4 py-2 text-xs uppercase tracking-wide text-muted-foreground">
          <span>{code.language || 'plain text'}</span>
          {code.show_line_numbers ? <span>行号</span> : null}
        </div>
        <pre className="overflow-x-auto p-4 text-sm leading-6">
          <code className="flex gap-4">
            {code.show_line_numbers && (
              <span className="select-none text-right text-muted-foreground">
                {lines.map((_, index) => (
                  <span key={index} className="block">
                    {index + 1}
                  </span>
                ))}
              </span>
            )}
            <span>
              {lines.map((line, index) => (
                <span key={index} className="block">
                  {line || '\u00A0'}
                </span>
              ))}
            </span>
          </code>
        </pre>
      </div>
    </BlockWrapper>
  );
};