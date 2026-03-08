"use client";

import React from 'react';
import { BaseBlockRendererProps } from './types';
import { BlockWrapper } from './BlockWrapper';
import {
  HeadingBlockRenderer,
  ParagraphBlockRenderer,
  MathBlockRenderer,
  FigureBlockRenderer,
  TableBlockRenderer,
  CodeBlockRenderer,
  ListBlockRenderer,
  QuoteBlockRenderer,
  DividerBlockRenderer,
  ParseBlockRenderer
} from './index';

export const BlockRenderer: React.FC<BaseBlockRendererProps> = (props) => {
  switch (props.block.type) {
    case 'heading':
      return <HeadingBlockRenderer {...props} />;
    case 'paragraph':
      return <ParagraphBlockRenderer {...props} />;
    case 'math':
      return <MathBlockRenderer {...props} />;
    case 'figure':
      return <FigureBlockRenderer {...props} />;
    case 'table':
      return <TableBlockRenderer {...props} />;
    case 'code':
      return <CodeBlockRenderer {...props} />;
    case 'ordered-list':
      return <ListBlockRenderer {...props} ordered />;
    case 'unordered-list':
      return <ListBlockRenderer {...props} ordered={false} />;
    case 'quote':
      return <QuoteBlockRenderer {...props} />;
    case 'divider':
      return <DividerBlockRenderer {...props} />;
    case 'parse-block':
      return <ParseBlockRenderer {...props} />;
    default:
      const unknownBlock = props.block as any;
      return (
        <BlockWrapper
          block={props.block}
          onEditBlock={props.onEditBlock}
          onMoveBlockUp={props.onMoveBlockUp}
          onMoveBlockDown={props.onMoveBlockDown}
          onCopyBlock={props.onCopyBlock}
          onDeleteBlock={props.onDeleteBlock}
          onAddBlock={props.onAddBlock}
          onBlockClick={props.onBlockClick}
          isSelected={props.isSelected}
          hasNote={props.hasNote}
          isClickable={props.isClickable}
        >
          <p className="text-sm text-muted-foreground">
            暂不支持的内容类型：{unknownBlock.type}
          </p>
        </BlockWrapper>
      );
  }
};