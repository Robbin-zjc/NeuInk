/**
 * Block 编辑数据类型定义
 * 
 * 这些类型用于编辑器组件，对应后端的 BlockUpdateRequest
 * 与后端 API schemas 保持一致
 */

import type { InlineNode } from '../../paper-detail/domain/inline-types';

// ==================== 多语言文本 ====================

export interface MultilingualText {
  en?: InlineNode[];
  zh?: InlineNode[];
}

// ==================== 编辑数据类型 ====================
// 对应后端 BlockUpdateRequest 中的各个字段

export interface HeadingEditData {
  level: 1 | 2 | 3 | 4 | 5 | 6;
  content: MultilingualText;
  number?: string;
}

export interface ParagraphEditData {
  content: MultilingualText;
  align?: 'left' | 'center' | 'right' | 'justify';
}

export interface MathEditData {
  latex: string;
  label?: string;
  number?: number;
}

export interface CodeEditData {
  language?: string;
  code: string;
  caption?: MultilingualText;
  showLineNumbers?: boolean;
}

export interface FigureEditData {
  alt?: string;
  caption: MultilingualText;
  description?: MultilingualText;
  width?: string;
  height?: string;
}

export interface TableEditData {
  caption: MultilingualText;
  content: string;
  description?: MultilingualText;
  number?: number;
}

export interface ListItemEditData {
  content: MultilingualText;
}

export interface OrderedListEditData {
  items: ListItemEditData[];
  start: number;
}

export interface UnorderedListEditData {
  items: ListItemEditData[];
}

export interface QuoteEditData {
  content: MultilingualText;
  author?: string;
}

// ==================== 导出 InlineNode 以便其他文件使用 ====================

export type { InlineNode };

