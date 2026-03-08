"use client";

import React from 'react';
import { BaseBlockRendererProps } from './types';
import { BlockWrapper } from './BlockWrapper';
import { extractNoteProps } from './utils';

export const DividerBlockRenderer: React.FC<BaseBlockRendererProps> = (props) => {
  const {
    block,
    isSearchHit,
    isActiveSearchHit,
    onMoveBlockUp,
    onMoveBlockDown,
    onCopyBlock,
    onDeleteBlock,
    onAddBlock
  } = props;

  return (
    <BlockWrapper
      block={block}
      isSearchHit={isSearchHit}
      isActiveSearchHit={isActiveSearchHit}
      onEditBlock={undefined}
      onMoveBlockUp={onMoveBlockUp}
      onMoveBlockDown={onMoveBlockDown}
      onCopyBlock={onCopyBlock}
      onDeleteBlock={onDeleteBlock}
      onAddBlock={onAddBlock}
      {...extractNoteProps(props)}
    >
      <div className="border-t border-dashed" />
    </BlockWrapper>
  );
};