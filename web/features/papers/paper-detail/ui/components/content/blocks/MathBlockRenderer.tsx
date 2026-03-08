"use client";

import React, { useEffect, useState } from 'react';
import { BaseBlockRendererProps } from './types';
import { BlockWrapper } from './BlockWrapper';
import { MathEditor } from './editors/MathEditor';
import { extractNoteProps } from './utils';
import { MathBlock } from '@/features/papers/shared/domain';
import { useUpdateBlockMutationWithOptimistic } from '@/features/papers/paper-detail/application/hooks/usePaperDetailMutations';

interface BlockMathProps {
  latex: string;
}

const ensureKatexStylesheet = () => {
  if (typeof document === 'undefined') return;
  const id = 'katex-stylesheet';
  if (document.getElementById(id)) return;

  const link = document.createElement('link');
  link.id = id;
  link.rel = 'stylesheet';
  link.href = 'https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.css';
  link.crossOrigin = 'anonymous';
  document.head.appendChild(link);
};

const BlockMath: React.FC<BlockMathProps> = ({ latex }) => {
  const [html, setHtml] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    import('katex')
      .then((katex) => {
        if (cancelled) return;
        ensureKatexStylesheet();

        const rendered = katex.renderToString(latex, {
          displayMode: true, // ✅ 行间公式（关键）
          throwOnError: false,
          output: 'html',
          strict: 'ignore'
        });

        setHtml(rendered);
      })
      .catch(() => {
        if (!cancelled) setHtml(null);
      });

    return () => {
      cancelled = true;
    };
  }, [latex]);

  if (html) {
    return (
      <div
        className="w-full overflow-x-auto text-base"
        // KaTeX 的 displayMode 会输出块级结构，这里用 div 更合适
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }

  // fallback（KaTeX 加载失败时）
  return (
    <div className="w-full overflow-x-auto font-mono text-sm text-purple-600">
      {`$$${latex}$$`}
    </div>
  );
};

export const MathBlockRenderer: React.FC<BaseBlockRendererProps> = (props) => {
  const {
    block,
    lang,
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
  const math = block as MathBlock;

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

  const handleSave = (data: Partial<MathBlock>) => {
    if (updateBlockMutation) {
      updateBlockMutation.mutate(data, {
        onSuccess: () => setIsEditing(false),
      });
    } else {
      setIsEditing(false);
    }
  };

  const handleCancel = () => setIsEditing(false);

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
        <MathEditor block={math} onSave={handleSave} onCancel={handleCancel} />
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
      <div className="flex flex-col items-center gap-2">
        {/* ✅ 行间公式：不再用 InlineRenderer */}
        <div className="flex w-full justify-center">
          <BlockMath latex={math.latex} />
        </div>

        {(globalNumber || math.number) ? (
          <span className="text-sm text-muted-foreground font-medium">
            {lang === 'zh' ? '公式' : 'Equation'} {globalNumber ?? math.number}
          </span>
        ) : null}
      </div>
    </BlockWrapper>
  );
};
