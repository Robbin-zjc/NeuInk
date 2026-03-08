"use client";

import React from 'react';
import { BaseBlockRendererProps } from './types';
import { BlockWrapper } from './BlockWrapper';

export const ParseBlockRenderer: React.FC<BaseBlockRendererProps> = ({
  block,
  isSearchHit,
  isActiveSearchHit,
  onEditBlock,
  onMoveBlockUp,
  onMoveBlockDown,
  onCopyBlock,
  onDeleteBlock,
  onAddBlock
}) => {
  const parse = block as Extract<typeof block, { type: 'parse-block' }>;
  return (
    <BlockWrapper
      block={block}
      isSearchHit={isSearchHit}
      isActiveSearchHit={isActiveSearchHit}
      onEditBlock={onEditBlock}
      onMoveBlockUp={onMoveBlockUp}
      onMoveBlockDown={onMoveBlockDown}
      onCopyBlock={onCopyBlock}
      onDeleteBlock={onDeleteBlock}
      onAddBlock={onAddBlock}
    >
      <div className="space-y-2">
        <p className="text-sm text-muted-foreground">
          解析状态：<span className="font-medium text-foreground">{parse.status}</span>
        </p>
        {parse.message ? (
          <p className="rounded bg-muted px-3 py-2 text-sm text-muted-foreground">
            {parse.message}
          </p>
        ) : null}
        <pre className="rounded bg-muted/50 p-3 text-xs text-muted-foreground">
          {parse.source_text}
        </pre>
      </div>
    </BlockWrapper>
  );
};