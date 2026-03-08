/**
 * 论文内容类型定义
 * 包含 Section, Block, InlineNode 等核心内容结构
 */

// ==================== 行内节点 (InlineNode) ====================
// 从 inline-types 导入标准的 InlineNode 定义
import type { InlineNode } from '../../paper-detail/domain/inline-types'

// ==================== 多语言内容 ====================

export interface MultilingualText {
  en?: InlineNode[]
  zh?: InlineNode[]
}

// ==================== 内容块 (ContentBlock) ====================

export interface HeadingBlock {
  id: string
  type: 'heading'
  level: 1 | 2 | 3 | 4 | 5 | 6
  content: MultilingualText
  number?: string
}

export interface ParagraphBlock {
  id: string
  type: 'paragraph'
  content: MultilingualText
  align?: 'left' | 'center' | 'right' | 'justify'
}

export interface FigureBlock {
  id: string
  type: 'figure'
  src: string
  alt?: string
  number: number
  caption: MultilingualText
  description?: MultilingualText
  width?: string
  height?: string
  uploaded_filename?: string
  file_size?: number
}

export interface TableBlock {
  id: string
  type: 'table'
  number: number
  caption: MultilingualText
  content: string
  description?: MultilingualText
}

export interface MathBlock {
  id: string
  type: 'math'
  latex: string
  label?: string
  number: number
}

export interface CodeBlock {
  id: string
  type: 'code'
  language: string
  code: string
  caption?: MultilingualText
  show_line_numbers?: boolean
}

export interface OrderedListItem {
  content: MultilingualText
}

export interface OrderedListBlock {
  id: string
  type: 'ordered-list'
  items: OrderedListItem[]
  start: number
}

export interface UnorderedListItem {
  content: MultilingualText
}

export interface UnorderedListBlock {
  id: string
  type: 'unordered-list'
  items: UnorderedListItem[]
}

export interface QuoteBlock {
  id: string
  type: 'quote'
  content: MultilingualText
  author?: string
}

export interface DividerBlock {
  id: string
  type: 'divider'
}

export interface ParseBlock {
  id: string
  type: 'parse-block'
  source_text: string
  status: 'pending' | 'running' | 'awaiting-choice' | 'applied' | 'failed'
  message?: string
  candidate_blocks: any[]
  created_at: string
  updated_at: string
  extra?: Record<string, any>
}

export type ContentBlock =
  | HeadingBlock
  | ParagraphBlock
  | FigureBlock
  | TableBlock
  | MathBlock
  | CodeBlock
  | OrderedListBlock
  | UnorderedListBlock
  | QuoteBlock
  | DividerBlock
  | ParseBlock

// ==================== 章节 (Section) ====================

export interface Section {
  id: string
  number?: string
  title: string
  title_zh?: string
  blocks: ContentBlock[]
}

// ==================== 参考文献 ====================

export interface RawReferenceEntry {
  content: string
}

export interface StructuredReference {
  id: string
  content: string  // 原始参考文献内容
  authors?: string[]
  title?: string
  year?: number
  doi?: string
  url?: string
}

// PaperReferences 直接是参考文献列表
export type PaperReferences = StructuredReference[]

// ==================== 附件 ====================

export interface AttachmentInfo {
  url: string
  key: string
  size: number
  uploaded_at: string
}

export interface PaperAttachments {
  pdf?: AttachmentInfo
  markdown?: AttachmentInfo
  content_list?: AttachmentInfo
  model?: AttachmentInfo
  layout?: AttachmentInfo
  extra?: Record<string, any>
}

// ==================== 论文内容 ====================

export interface PaperContent {
  metadata: any
  abstract?: Record<string, string>
  keywords: string[]
  sections: Section[]
  appendix_sections?: Section[]
  references: PaperReferences
  attachments: PaperAttachments
  parse_status?: any
  extra?: Record<string, any>
}

// ==================== 请求类型 ====================

export interface CreateSectionRequest {
  id: string
  number?: string
  title: string
  title_zh?: string
  position: number
  is_appendix?: boolean
}

export interface UpdateSectionRequest {
  title?: string
  title_zh?: string
  number?: string
}

export interface CreateBlockRequest {
  id: string
  type: ContentBlock['type']
  position: number
  content: any
}

export interface UpdateBlockRequest {
  [key: string]: any
}

export interface UpdateReferencesRequest extends Array<StructuredReference> {}

export interface UpdateAbstractKeywordsRequest {
  abstract?: Record<string, string>
  keywords?: string[]
}

export interface UpdateMetadataRequest {
  title?: string
  title_zh?: string
  authors?: Array<{
    name: string
    affiliation?: string
    email?: string
  }>
  year?: number
  publication?: string
  doi?: string
  article_type?: string
  sci_quartile?: string
  cas_quartile?: string
  ccf_rank?: string
  impact_factor?: number
  language?: string
  page_count?: number
  arxiv_id?: string
  issn_isbn?: string
  categories?: string[]
  source_url?: string
  tags?: string[]
}

