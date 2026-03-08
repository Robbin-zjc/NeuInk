"use client";

import React, { useState, useMemo } from 'react';
import { BaseBlockRendererProps } from './types';
import { BlockWrapper } from './BlockWrapper';
import { InlineRenderer } from '../inline/InlineRenderer';
import { resolveInlineContent, sanitizeHtml, extractNoteProps } from './utils';
import { TableEditor } from './editors/TableEditor';
import { TableBlock } from '@/features/papers/shared/domain';
import { useUpdateBlockMutationWithOptimistic } from '@/features/papers/paper-detail/application/hooks/usePaperDetailMutations';

export const TableBlockRenderer: React.FC<BaseBlockRendererProps> = (props) => {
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
    globalNumber,
    isClickable
  } = props;
  const [isEditing, setIsEditing] = useState(false);
  const table = block as TableBlock;
  const { primary: captionPrimary, secondary: captionSecondary } = resolveInlineContent(table.caption, lang);
  const { primary: descPrimary, secondary: descSecondary } = resolveInlineContent(table.description, lang);
  const sanitized = useMemo(() => sanitizeHtml(table.content || ''), [table.content]);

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

  const handleSave = (data: Partial<TableBlock>) => {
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
        <TableEditor
          block={table}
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
      <div className="space-y-3">
        <div className="overflow-x-auto rounded border">
          <style>{`
            .table-renderer table {
              width: 100%;
              border-collapse: collapse;
              background-color: var(--background);
            }
            .table-renderer th,
            .table-renderer td {
              padding: 12px;
              text-align: center;
              border: 1px solid var(--border);
              min-height: 40px;
              line-height: 1.5;
              vertical-align: middle;
            }
            .table-renderer th {
              background-color: var(--muted);
              font-weight: 600;
              color: var(--foreground);
            }
            .table-renderer td {
              color: var(--foreground);
            }
            .table-renderer tbody tr:nth-child(even) {
              background-color: var(--muted)/30;
            }
            .table-renderer tbody tr:hover {
              background-color: var(--muted)/50;
            }
          `}</style>
          <div
            className="table-renderer min-w-full overflow-hidden"
            dangerouslySetInnerHTML={{ __html: sanitized }}
          />
        </div>
        <div className="space-y-2 text-sm text-muted-foreground text-center">
          {/* 表格标题 */}
          <div className="flex items-center justify-center">
            <span className="font-medium text-foreground">
              {lang === 'zh' ? '表' : 'Table'} {globalNumber ?? table.number ?? '?'}:{' '}
            </span>
            <span className="inline">
              {captionPrimary?.length ? (
                <InlineRenderer
                  content={captionPrimary}
                  lang={lang}
                  searchQuery={searchQuery}
                  referenceMap={referenceMap}
                />
              ) : null}
            </span>
            {lang === 'bilingual' && captionSecondary?.length && (
              <span className="ml-2 text-muted-foreground inline" style={{ fontSize: '0.9em' }}>
                / <InlineRenderer
                  content={captionSecondary}
                  lang="zh"
                  searchQuery={searchQuery}
                  referenceMap={referenceMap}
                />
              </span>
            )}
          </div>

          {/* 表格描述（双语不需要分割线） */}
          {descPrimary?.length ? (
            <div className="text-xs leading-relaxed space-y-1">
              <div>
                <InlineRenderer
                  content={descPrimary}
                  lang={lang}
                  searchQuery={searchQuery}
                  referenceMap={referenceMap}
                />
              </div>
              {lang === 'bilingual' && descSecondary?.length ? (
                <div className="text-muted-foreground/80">
                  <InlineRenderer
                    content={descSecondary}
                    lang="zh"
                    searchQuery={searchQuery}
                    referenceMap={referenceMap}
                  />
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </BlockWrapper>
  );
};