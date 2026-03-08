"use client";

import React, { useState } from 'react';
import { BaseBlockRendererProps } from './types';
import { BlockWrapper } from './BlockWrapper';
import { InlineRenderer } from '../inline/InlineRenderer';
import { resolveInlineContent, MISSING_IMAGE, extractNoteProps } from './utils';
import { FigureEditor } from './editors/FigureEditor';
import { useUploadImageBlockMutationWithOptimistic } from '@/features/papers/paper-detail/application/hooks/usePaperDetailMutations';

export const FigureBlockRenderer: React.FC<BaseBlockRendererProps> = (props) => {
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
  const figure = block as Extract<typeof block, { type: 'figure' }>;
  const { primary: captionPrimary, secondary: captionSecondary } = resolveInlineContent(figure.caption, lang);
  const { primary: descPrimary, secondary: descSecondary } = resolveInlineContent(figure.description, lang);
  const [imageError, setImageError] = useState(false);

  // 创建乐观更新的mutation（仅在有必要的参数时）
  // 注意：Hook必须在组件顶层调用，不能在useMemo内部调用
  const updateImageBlockMutation = (paperId && paperType && sectionId)
    ? useUploadImageBlockMutationWithOptimistic(
        { paperId, paperType },
        sectionId,
        block.id // 编辑现有块
      )
    : null;

  const handleImageError = () => {
    setImageError(true);
  };

  const handleEdit = () => {
    setIsEditing(true);
    onEditBlock?.(block.id);
  };

  const handleSave = (data: Partial<typeof figure>) => {
    if (!updateImageBlockMutation) {
      setIsEditing(false);
      return;
    }

    // 检查是否有文件要上传
    const blockDataWithoutFile = { ...data };
    const file = (blockDataWithoutFile as any).file as File | undefined;
    if (file) {
      delete (blockDataWithoutFile as any).file;
    }

    // 检查是否有真实文件
    const hasRealFile = file && file.size > 0 && file.name !== 'empty.txt';

    // 如果有真实文件，从 blockData 中移除 src（让乐观更新使用 ObjectURL）
    // 如果没有真实文件，保留 src（可能是修改了其他属性）
    if (hasRealFile) {
      delete (blockDataWithoutFile as any).src;
    }

    updateImageBlockMutation.mutate(
      { blockData: blockDataWithoutFile, file: file || new File([''], 'empty.txt') },
      {
        onSuccess: () => {
          setIsEditing(false);
        },
        onError: () => {
          // 图片编辑失败
        }
      }
    );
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
        <FigureEditor
          block={figure}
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
      <figure className="space-y-3">
        <div className="relative overflow-hidden rounded-lg border bg-muted/20 p-8 flex justify-center">
          {imageError ? (
            <div className="flex items-center justify-center h-64 bg-muted/50 text-muted-foreground">
              <div className="text-center">
                <svg className="mx-auto h-12 w-12 text-muted-foreground/50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2-2v12a2 2 0 002-2z" />
                </svg>
                <p className="mt-2 text-sm">图片加载失败</p>
                <p className="text-xs text-muted-foreground/70 mt-1">{figure.src}</p>
              </div>
            </div>
          ) : (
            <img
              src={figure.src || MISSING_IMAGE}
              alt={figure.alt || captionPrimary?.map(node => 'content' in node ? (node as any).content : '').join(' ') || 'figure'}
              style={{
                width: figure.width ? `${figure.width}px` : 'auto',
                height: figure.height ? `${figure.height}px` : 'auto',
                maxWidth: '100%',
              }}
              className="object-contain"
              onError={handleImageError}
            />
          )}
        </div>
        <figcaption className="space-y-2 text-sm text-muted-foreground text-center">
          {/* 图片标题 */}
          <div className="flex items-center justify-center">
            <span className="font-medium text-foreground">
              {lang === 'zh' ? '图' : 'Figure'} {globalNumber ?? figure.number ?? '?'}:{' '}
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

          {/* 图片描述 */}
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
        </figcaption>
      </figure>
    </BlockWrapper>
  );
};