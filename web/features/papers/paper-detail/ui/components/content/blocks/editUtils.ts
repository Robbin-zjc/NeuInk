/**
 * Block 编辑工具函数
 * 
 * 提供 Block 数据和编辑数据之间的转换
 */

import {
  ContentBlock,
  HeadingBlock,
  ParagraphBlock,
  MathBlock,
  CodeBlock,
  FigureBlock,
  TableBlock,
  OrderedListBlock,
  UnorderedListBlock,
  QuoteBlock,
} from '@/features/papers/shared/domain';
import {
  InlineNode,
  MultilingualText,
  HeadingEditData,
  ParagraphEditData,
  MathEditData,
  CodeEditData,
  FigureEditData,
  TableEditData,
  OrderedListEditData,
  UnorderedListEditData,
  QuoteEditData,
} from '@/features/papers/shared/domain/edit-types';

// ==================== Inline Content Conversion ====================

/**
 * 将 InlineNode[] 转换为纯文本
 */
export function inlineNodesToText(nodes?: InlineNode[]): string {
  if (!nodes || nodes.length === 0) return '';
  
  return nodes
    .map((node) => {
      if (node.type === 'text') return node.content;
      if (node.type === 'link') return node.text;
      if (node.type === 'inline-math') return `$${node.latex}$`;
      if (node.type === 'citation') return node.display_text;
      if (node.type === 'figure-ref') return node.display_text;
      if (node.type === 'table-ref') return node.display_text;
      if (node.type === 'section-ref') return node.display_text;
      if (node.type === 'equation-ref') return node.display_text;
      if (node.type === 'footnote') return node.display_text;
      return '';
    })
    .join('');
}

/**
 * 将纯文本转换为 InlineNode[]
 */
export function textToInlineNodes(text: string): InlineNode[] {
  if (!text || text.trim() === '') return [];
  return [{ type: 'text', content: text }];
}

/**
 * 从 MultilingualText 提取文本
 */
export function extractMultilingualText(content?: MultilingualText): {
  en: string;
  zh: string;
} {
  return {
    en: inlineNodesToText(content?.en),
    zh: inlineNodesToText(content?.zh),
  };
}

/**
 * 创建 MultilingualText
 */
export function createMultilingualText(en: string, zh: string): MultilingualText {
  return {
    en: textToInlineNodes(en),
    zh: textToInlineNodes(zh),
  };
}

// ==================== Block to Edit Data ====================

export function headingToEditData(block: HeadingBlock): HeadingEditData {
  const { en, zh } = extractMultilingualText(block.content);
  return {
    level: block.level,
    content_en: en,
    content_zh: zh,
    number: block.number,
  };
}

export function paragraphToEditData(block: ParagraphBlock): ParagraphEditData {
  const { en, zh } = extractMultilingualText(block.content);
  return {
    content_en: en,
    content_zh: zh,
    align: block.align,
  };
}

export function mathToEditData(block: MathBlock): MathEditData {
  return {
    latex: block.latex,
    label: block.label,
  };
}

export function codeToEditData(block: CodeBlock): CodeEditData {
  const { en, zh } = extractMultilingualText(block.caption);
  return {
    code: block.code,
    language: block.language || 'plaintext',
    caption_en: en,
    caption_zh: zh,
    show_line_numbers: block.show_line_numbers,
  };
}

export function figureToEditData(block: FigureBlock): FigureEditData {
  const caption = extractMultilingualText(block.caption);
  const description = extractMultilingualText(block.description);
  return {
    src: block.src,
    alt: block.alt,
    caption_en: caption.en,
    caption_zh: caption.zh,
    description_en: description.en,
    description_zh: description.zh,
    width: block.width,
    height: block.height,
  };
}

export function tableToEditData(block: TableBlock): TableEditData {
  const caption = extractMultilingualText(block.caption);
  const description = extractMultilingualText(block.description);
  return {
    content: block.content,
    caption_en: caption.en,
    caption_zh: caption.zh,
    description_en: description.en,
    description_zh: description.zh,
  };
}

export function orderedListToEditData(block: OrderedListBlock): OrderedListEditData {
  return {
    items: block.items.map((item) => {
      const { en, zh } = extractMultilingualText(item.content);
      return { content_en: en, content_zh: zh };
    }),
    start: block.start,
  };
}

export function unorderedListToEditData(block: UnorderedListBlock): UnorderedListEditData {
  return {
    items: block.items.map((item) => {
      const { en, zh } = extractMultilingualText(item.content);
      return { content_en: en, content_zh: zh };
    }),
  };
}

export function quoteToEditData(block: QuoteBlock): QuoteEditData {
  const { en, zh } = extractMultilingualText(block.content);
  return {
    content_en: en,
    content_zh: zh,
    author: block.author,
  };
}

